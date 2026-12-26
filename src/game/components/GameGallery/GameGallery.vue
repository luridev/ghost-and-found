<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, type ObjectDirective } from 'vue';
import GameButton from '@/game/components/GameButton/GameButton.vue';
import GameIcon from '@/game/components/GameIcon/GameIcon.vue';
import { portraitThumb } from '@/game/skin/skin';
import { useActions } from '@/game/useGame/useGame';
import type { GameGalleryProps } from '@/game/components/GameGallery/types';

import '@/game/components/GameFrame/GameFrame.css';

defineOptions({ inheritAttrs: false });

const props = defineProps<GameGalleryProps>();

const { act } = useActions();

const cards = computed(() => props.state.catalog.humans.map((key, index) => {
  const available = props.state.unlocked.has(key);
  const title = `Персонаж ${index + 1}${available ? '' : ', закрыт'}`;
  const action = `human:${index}` as const;

  return { key, title, action, available, preview: portraitThumb(key) };
}));

const list = useTemplateRef<HTMLUListElement>('list');
const cursor = ref(-1);
let observer: IntersectionObserver | undefined;

// Only nearby rows retain a decoded preview while scrolling.
const vPreview: ObjectDirective<HTMLImageElement, string> = {
  mounted(img, { value }) {
    observer ??= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target;

        if (el instanceof HTMLImageElement && el.dataset.preview !== undefined && entry.isIntersecting) {
          el.src = el.dataset.preview;
        } else {
          el.removeAttribute('src');
        }
      }
    }, { root: img.closest('ul'), rootMargin: '240px 0px' });

    img.dataset.preview = value;
    observer.observe(img);
  },
  unmounted(img) {
    observer?.unobserve(img);
  },
};

onMounted(() => {
  cursor.value = cards.value.findIndex((card) => card.available);

  if (cursor.value >= 0) {
    list.value?.querySelectorAll('button')[cursor.value]?.scrollIntoView({ block: 'center' });
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

// Suppress clicks after a swipe ending on the original card.
let pointer: PointerEvent | undefined;
let dragged = false;

function handlePointerDown(event: PointerEvent): void {
  pointer = event;
  dragged = false;
}

function handlePointerMove(event: PointerEvent): void {
  if (pointer !== undefined && Math.hypot(event.clientX - pointer.clientX, event.clientY - pointer.clientY) > 10) {
    dragged = true;
  }
}

function handlePointerEnd(event: PointerEvent): void {
  if (event.type === 'pointercancel') {
    dragged = true;
  }

  pointer = undefined;
}

function handleClick(event: MouseEvent, index: number): void {
  if (event.detail > 0 && dragged) {
    return;
  }

  if (event.currentTarget instanceof HTMLButtonElement) {
    event.currentTarget.focus({ preventScroll: true });
  }

  cursor.value = index;
  act(cards.value[index].action);
}

function handleKeydown(event: KeyboardEvent): void {
  if (!event.key.startsWith('Arrow') && !['Home', 'End'].includes(event.key)) {
    return;
  }

  const buttons = list.value?.querySelectorAll('button');

  if (cursor.value < 0 || buttons === undefined || buttons.length === 0) {
    return;
  }

  event.preventDefault();

  let columns = 1;

  while (columns < buttons.length && buttons[columns].offsetTop === buttons[0].offsetTop) {
    columns += 1;
  }

  const step = event.key === 'ArrowUp'
    ? -columns
    : event.key === 'ArrowDown'
      ? columns
      : event.key === 'ArrowLeft' || event.key === 'End' ? -1 : 1;

  let next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : cursor.value + step;

  while (next >= 0 && next < buttons.length && buttons[next].disabled) {
    next += step;
  }

  if (next >= 0 && next < buttons.length) {
    buttons[next].focus();
  }
}
</script>

<template>
  <section
    v-bind="$attrs"
    class="GameGallery SafeArea"
    aria-labelledby="galleryTitle"
  >
    <div class="GameGallery__sheet GameFrame">
      <header class="GameFrame__header">
        <h1 id="galleryTitle">
          Коллекция
          <small>{{ props.state.unlocked.size }} / {{ cards.length }}</small>
        </h1>

        <GameButton
          round
          action="back"
          label="Назад"
          icon="close"
        />
      </header>

      <ul
        ref="list"
        class="GameGallery__shelf GameFrame__body"
        aria-labelledby="galleryTitle"
        :tabindex="cursor < 0 ? 0 : -1"
      >
        <li
          v-for="(card, index) in cards"
          :key="card.key"
        >
          <button
            type="button"
            class="GameGallery__card"
            :disabled="!card.available"
            v-bind="{ 'data-action': card.action }"
            :aria-label="card.title"
            :tabindex="index === cursor ? 0 : -1"
            @focus="() => cursor = index"
            @keydown="handleKeydown"
            @pointerdown="handlePointerDown"
            @pointermove="handlePointerMove"
            @pointercancel="handlePointerEnd"
            @pointerup="handlePointerEnd"
            @click="(event) => handleClick(event, index)"
          >
            <img
              v-if="card.available"
              v-preview="card.preview"
              class="GameGallery__preview"
              alt=""
              draggable="false"
              decoding="async"
            />

            <GameIcon
              v-else
              class="GameGallery__lock"
              name="lock"
            />
          </button>
        </li>
      </ul>
    </div>
  </section>
</template>

<style>
.GameGallery {
  display: grid;
  place-items: center;
}

.GameGallery__sheet {
  width: min(var(--available), 654px);
  height: min(748px, calc(100dvh - var(--top) - var(--bottom) - 24px));
  padding-bottom: 12px;
}

.GameGallery small {
  display: block;
  margin-top: 4px;
  font: 800 14px/1.2 Nunito, sans-serif;
  color: var(--gold);
  font-variant-numeric: tabular-nums;
}

.GameGallery__shelf {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(88px, 30%), 1fr));
  align-content: start;
  gap: clamp(8px, 2vw, 12px);
  padding: 14px 10px;
  touch-action: pan-y;
}

.GameGallery__card {
  display: grid;
  place-items: center;
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 12px;
  border: 1px solid #e4aaffad;
  background: radial-gradient(ellipse at 50% 40%, #a966bc, #652e83 67%, #3a1951);
  overflow: hidden;
  scroll-margin: 10px;
  box-shadow: inset 0 1px 1px #ffffff20, 0 4px 8px #17052677;
  transition: transform .18s, filter .18s;
}

.GameGallery__preview {
  position: absolute;
  width: 92%;
  height: 92%;
  object-fit: contain;
  filter: drop-shadow(0 4px 4px #210f24a1);
}

.GameGallery__preview:not([src]) {
  visibility: hidden;
}

.GameGallery__card:disabled {
  border-color: var(--fine);
  background: var(--fine);
  box-shadow: none;
  opacity: .55;
}

.GameGallery__lock {
  width: 28%;
  height: auto;
  color: var(--muted);
}

@media (height <= 520px) {
  .GameGallery__sheet {
    height: calc(100dvh - var(--top) - var(--bottom) - 16px);
  }

  .GameGallery small {
    display: inline-block;
    margin: 0;
  }
}
</style>
