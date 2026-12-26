<script setup lang="ts">
import { computed, defineAsyncComponent, type Component, useTemplateRef, watch } from 'vue';
import GameButton from '@/game/components/GameButton/GameButton.vue';
import GameDialog from '@/game/components/GameDialog/GameDialog.vue';
import GameGallery from '@/game/components/GameGallery/GameGallery.vue';
import GameHud from '@/game/components/GameHud/GameHud.vue';
import GameIcon from '@/game/components/GameIcon/GameIcon.vue';
import MainMenu from '@/game/components/MainMenu/MainMenu.vue';
import { menuImage } from '@/game/skin/skin';
import { useGame } from '@/game/useGame/useGame';

defineOptions({ inheritAttrs: false });

const EffectPanel = import.meta.env.DEV
  ? defineAsyncComponent<Component>(() => import('@/game/components/EffectPanel/EffectPanel.vue'))
  : undefined;

const ui = useTemplateRef<HTMLElement>('ui');
const field = useTemplateRef<HTMLElement>('field');
const space = useTemplateRef<HTMLElement>('space');
const { s } = useGame(field, space);
const screen = computed(() => s.value.screen);
const gallery = computed(() => ['collection', 'portrait'].includes(screen.value));
const modal = computed(() => ['settings', 'confirm', 'victory', 'portrait', 'error'].includes(screen.value));
const menu = computed(() => screen.value === 'menu' || (screen.value === 'settings' && s.value.level === undefined));
const loading = computed(() => screen.value === 'loading');

const appClass = computed(() => ({
  App_still: !s.value.motion,
  App_suspended: modal.value || s.value.panel,
}));

const dim = computed(() => gallery.value || loading.value);

// Native dialogs return focus to their opener. Full-screen navigation replaces it.
watch(screen, (next, previous) => {
  if (previous === 'loading') {
    return;
  }

  const action = next === 'menu'
    ? ['collection', 'settings'].includes(previous) ? previous : 'play'
    : gallery.value && previous === 'menu' ? 'back' : undefined;

  if (action !== undefined) {
    ui.value?.querySelector<HTMLElement>(`[data-action="${action}"]`)?.focus({ preventScroll: true });
  }
}, { flush: 'post' });
</script>

<template>
  <main
    v-bind="$attrs"
    class="App"
    :class="appClass"
  >
    <div
      id="game"
      ref="field"
      class="App__field"
      tabindex="0"
      role="application"
      aria-label="Игровое поле. Выберите вещь стрелками, нажмите Enter, чтобы подобрать."
    ></div>

    <div
      id="space"
      ref="space"
      class="App__space"
    ></div>

    <div
      id="ui"
      ref="ui"
      class="App__interface"
    >
      <div
        v-if="!s.level || loading"
        class="App__library"
        :class="{ App__library_dim: dim }"
      >
        <img
          class="Surface"
          :src="menuImage"
          alt=""
        />
      </div>

      <MainMenu
        v-if="menu"
        :music="s.preferences.music"
      />

      <GameGallery
        v-else-if="gallery"
        :state="s"
      />

      <div
        v-else-if="loading"
        class="App__waiting"
      >
        <GameIcon name="ghost" />

        <span role="status">Загрузка…</span>

        <GameButton
          v-if="s.catalog.objects.length"
          action="back"
          label="В меню"
          icon="home"
        />
      </div>

      <GameHud
        v-else-if="s.level"
        :key="s.level.index"
        :state="s"
        :level="s.level"
      />

      <GameDialog
        v-if="modal"
        :state="s"
      />

      <EffectPanel
        v-if="EffectPanel && s.panel"
        :state="s"
      />
    </div>
  </main>
</template>
