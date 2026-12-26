<script setup lang="ts">
import GameIcon from '@/game/components/GameIcon/GameIcon.vue';

defineOptions({ inheritAttrs: false });

const props = defineProps({ count: { type: Number, required: true } });
</script>

<template>
  <span
    v-bind="$attrs"
    class="SavedCount"
    aria-live="polite"
    aria-atomic="true"
  >
    <GameIcon
      name="ghost"
      class="SavedCount__icon"
    />

    <span>Спасено</span>

    <strong>{{ props.count }}</strong>
  </span>
</template>

<style>
.SavedCount__icon {
  flex: none;
  color: var(--gold);
}

.SavedCount strong {
  color: var(--hot);
  font-weight: 900;
}
</style>
