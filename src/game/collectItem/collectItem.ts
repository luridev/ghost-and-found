import type { Level, Progress, Search } from '@/game/types';

export function collectItem(search: Search, level: Pick<Level, 'targets' | 'human'>, key: string): Search {
  if (!level.targets.includes(key) || search.found.includes(key)) {
    return search;
  }

  const found = [...search.found, key];

  if (found.length < level.targets.length) {
    return { ...search, found };
  }

  // Only accepting the last missing target can award a rescue.
  const progress: Progress = {
    saved: search.progress.saved + 1,
    unlocked: new Set(search.progress.unlocked).add(level.human),
  };

  return { found, progress };
}
