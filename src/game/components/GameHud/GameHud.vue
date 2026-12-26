<script setup lang="ts">
import { computed } from 'vue';
import GameButton from '@/game/components/GameButton/GameButton.vue';
import GameIcon from '@/game/components/GameIcon/GameIcon.vue';
import SavedCount from '@/game/components/SavedCount/SavedCount.vue';
import { url } from '@/game/skin/skin';
import { names } from '@/game/text/text';
import type { GameHudProps } from '@/game/components/GameHud/types';

defineOptions({ inheritAttrs: false });

const props = defineProps<GameHudProps>();
const development = import.meta.env.DEV;
const transforming = computed(() => props.state.rescuing || props.state.screen === 'victory');

const message = computed(() => {
  if (props.state.rescuing) {
    return 'Кажется, я что-то вспоминаю…';
  }

  return transforming.value ? props.level.thanks : props.level.request;
});

const targets = computed(() => props.level.targets.map((key) => ({
  key,
  name: names[key] ?? key.replaceAll('-', ' '),
  src: url('objects', key),
  found: props.state.found.includes(key),
})));
</script>

<template>
  <header
    v-bind="$attrs"
    class="GameHud__ribbon GameHud__ribbon_top"
  >
    <SavedCount :count="props.state.saved" />

    <span
      class="GameHud__progress"
      role="status"
    >
      <span>Найдено</span>

      <strong>{{ props.state.found.length }} / {{ props.level.targets.length }}</strong>
    </span>

    <nav aria-label="Игра">
      <GameButton
        v-if="development"
        round
        action="effects"
        icon="effects"
        label="Эффекты"
        dialog
        :disabled="transforming"
      />

      <GameButton
        round
        action="music"
        :icon="props.state.preferences.music ? 'music' : 'mute'"
        label="Музыка"
        :pressed="props.state.preferences.music"
      />

      <GameButton
        round
        action="settings"
        icon="gear"
        label="Настройки"
        dialog
        :disabled="transforming"
      />

      <GameButton
        round
        action="leave"
        icon="home"
        label="Меню"
        dialog
        :disabled="transforming"
      />
    </nav>
  </header>

  <section
    class="GameHud__ribbon GameHud__ribbon_bottom"
    aria-label="Задание"
  >
    <div
      class="GameHud__visitor"
      :class="{ GameHud__visitor_transforming: transforming }"
    >
      <img
        class="GameHud__ghost"
        :src="url('ghosts', props.level.ghost)"
        :alt="transforming ? '' : 'Призрак'"
      />

      <img
        class="GameHud__human"
        :src="url('humans', props.level.human)"
        :alt="transforming ? 'Спасённый человек' : ''"
      />
    </div>

    <p
      class="GameHud__speech"
      role="status"
    >{{ message }}</p>

    <ul
      class="GameHud__targets"
      aria-label="Предметы"
    >
      <li
        v-for="target in targets"
        :key="target.key"
        :class="{ GameHud__item_acquired: target.found }"
      >
        <img
          :src="target.src"
          :alt="target.name"
        />

        <span
          v-if="target.found"
          class="GameHud__check"
          role="img"
          aria-label="Найдено"
        >
          <GameIcon name="check" />
        </span>
      </li>
    </ul>
  </section>
</template>

<style>
.GameHud__ribbon {
  position: absolute;
  left: 0;
  right: 0;
  align-items: center;
  pointer-events: auto;
  touch-action: none;
  padding-inline: calc(var(--edge) + var(--left)) calc(var(--edge) + var(--right));
  background: rgb(37 13 59 / 78%);
  box-shadow: 0 0 16px #19131f88;
  color: var(--cream);
  text-shadow: 0 1px 3px #1a082c;
}

.GameHud__ribbon_top {
  height: calc(var(--bar-top) + var(--top));
  top: 0;
  padding-top: var(--top);
  display: grid;
  grid-template-columns: minmax(0, 1fr) max-content minmax(max-content, 1fr);
  gap: clamp(8px, 2vw, 24px);
  border-bottom: 1px solid #edc0ff50;
}

.GameHud__ribbon_top .SavedCount {
  min-width: 0;
}

.GameHud__ribbon_top .SavedCount strong {
  overflow: hidden;
  text-overflow: ellipsis;
}

.GameHud__progress {
  font: 700 17px/1.2 var(--heading);
  white-space: nowrap;
}

.GameHud__ribbon_top nav {
  justify-self: end;
  display: flex;
  gap: clamp(5px, 1.4vw, 12px);
}

.GameHud__ribbon_bottom {
  height: calc(var(--bar-bottom) + var(--bottom));
  bottom: 0;
  padding-bottom: var(--bottom);
  display: flex;
  justify-content: center;
  border-top: 1px solid #edc0ff50;
  gap: clamp(10px, 2.2vw, 32px);
}

.GameHud__visitor {
  position: relative;
  flex: none;
  width: min(17vw, 92px, var(--bar-bottom) - 10px);
  aspect-ratio: 1;
  background: radial-gradient(ellipse, #f4afff44, transparent 71%);
  filter: drop-shadow(0 3px 4px #1a082c);
}

.GameHud__visitor img, .GameHud__targets img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.GameHud__human, .GameHud__visitor_transforming .GameHud__ghost {
  opacity: 0;
}

.GameHud__visitor_transforming .GameHud__ghost {
  animation: depart .46s both;
}

.GameHud__visitor_transforming .GameHud__human {
  opacity: 1;
}

.GameHud__speech {
  flex: 0 1 35ch;
  font-size: clamp(15px, 1.55vw, 18px);
}

.GameHud__targets {
  display: flex;
  align-items: center;
  min-width: 0;
  justify-content: center;
  gap: clamp(5px, 1.3vw, 11px);
}

.GameHud__targets li {
  position: relative;
  width: min(8vw, 72px, var(--bar-bottom) - 16px);
  aspect-ratio: 1;
  border: 1px solid #edc0ff3b;
  border-radius: 13px;
  background: #27113999;
}

.GameHud__targets .GameHud__item_acquired {
  border-color: var(--gold);
  background: #6a297aab;
  animation: found .34s ease;
}

.GameHud__check {
  position: absolute;
  right: -3%;
  bottom: -3%;
  display: grid;
  place-items: center;
  width: max(17px, 37%);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--gold);
  color: var(--sheet);
  box-shadow: 0 1px 4px #180022a3;
}

.GameHud__check svg {
  width: 76%;
  height: 76%;
  stroke-width: 3;
}

@media (width <= 745px) {
  .GameHud__speech {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }

  .GameHud__targets li {
    width: min(17vw, 68px, var(--bar-bottom) - 16px);
  }

  .GameHud__progress, .GameHud__ribbon_top .SavedCount {
    font-size: 15px;
    gap: 5px;
  }
}

@media (width <= 556px) {
  .GameHud__progress span, .GameHud__ribbon_top .SavedCount span {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
}

@media (height < 560px) {
  .GameHud__ribbon_top .GameButton_round {
    --size: 42px;
  }
}

@media (width <= 360px) {
  .GameHud__ribbon_top {
    --edge: 8px;

    gap: 5px;
  }

  .GameHud__ribbon_top nav {
    gap: 4px;
  }

  .GameHud__ribbon_top .GameButton_round {
    --size: clamp(34px, 12.5vw, 42px);
  }
}

@media (height <= 559px) {
  .GameHud__speech {
    font-size: 14px;
    max-width: 40ch;
  }
}

@keyframes found {
  40% {
    transform: scale(1.1);
    box-shadow: 0 0 18px #f4afff99;
  }
}

@keyframes depart {
  0% {
    opacity: 1;
  }

  55% {
    opacity: 1;
    transform: translateY(-6%) scale(1.07);
    filter: brightness(1.8);
  }

  100% {
    opacity: 0;
    transform: scale(.55);
  }
}
</style>
