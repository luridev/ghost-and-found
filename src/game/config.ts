import type { Effect } from '@/game/types';

export const categories = ['objects', 'backgrounds', 'ghosts', 'humans', 'music'] as const;

export const effects: Record<Effect, string> = {
  sway: 'Покачивание', flashlight: 'Фонарик', leaves: 'Листья', fog: 'Туман', storm: 'Гроза', web: 'Паутина',
};

export const durations = { exit: 240, rescue: 720, appear: 360 };

export const levelLimits = {
  minTargets: 3,
  maxTargets: 5,
  minDistractions: 35,
  maxDistractions: 65,
};

export const storage = {
  saved: 'ghost-and-found.saved-count',
  unlocked: 'ghost-and-found.unlocked',
  settings: 'ghost-and-found.settings',
};
