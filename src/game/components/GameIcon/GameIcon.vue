<script setup lang="ts">
import { iconPaths } from '@/game/components/GameIcon/config';
import type { GameIconProps } from '@/game/components/GameIcon/types';

defineOptions({ inheritAttrs: false });

const props = defineProps<GameIconProps>();
</script>

<template>
  <svg
    v-bind="$attrs"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="1.8"
  >
    <path :d="iconPaths[props.name]" />
  </svg>
</template>
