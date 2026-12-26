import { categories, levelLimits } from '@/game/config';
import { url } from '@/game/skin/skin';
import type { Art, Catalogue, Level } from '@/game/types';

const recent = new Map<string, HTMLImageElement>();

export async function catalogue(signal: AbortSignal): Promise<Catalogue> {
  const response = await fetch('./art/manifest.json', { cache: 'no-cache', signal });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json() as Catalogue;

  for (const key of categories) {
    const ids = data[key];
    const minimum = key === 'objects' ? levelLimits.maxTargets + levelLimits.maxDistractions : 1;

    if (!Array.isArray(ids) || ids.length < minimum
      || ids.some((id) => typeof id !== 'string' || id.trim() === '' || /[/\\]/.test(id))
      || new Set(ids).size !== ids.length) {
      throw new Error(`Неверный каталог ${key}`);
    }
  }

  return data;
}

export async function loadArt(level: Level, signal: AbortSignal): Promise<Art> {
  const background = url('backgrounds', level.background);

  const jobs = [
    background, url('ghosts', level.ghost), url('humans', level.human),
    ...level.items.map((i) => url('objects', i.key)),
  ];

  const loaded = new Map<string, HTMLImageElement>();

  for (const path of recent.keys()) {
    if (!path.includes('/objects/') && !jobs.includes(path)) {
      recent.delete(path);
    }
  }

  async function worker(): Promise<void> {
    while (jobs.length > 0) {
      signal.throwIfAborted();
      const path = jobs.shift();

      if (path === undefined) {
        return;
      }

      let img = recent.get(path);

      if (img !== undefined) {
        recent.delete(path);
      } else {
        img = new Image();
        img.src = path;
        await img.decode();
        signal.throwIfAborted();
      }

      loaded.set(path, img);
      recent.set(path, img);

      // One maximum-sized debug level plus a small reserve of reusable props.
      if (recent.size > 216) {
        for (const oldest of recent.keys()) {
          recent.delete(oldest);
          break;
        }
      }
    }
  }

  await Promise.all(Array.from({ length: 8 }, worker));

  function image(path: string) {
    const img = loaded.get(path);

    if (img === undefined) {
      throw new Error(path);
    }

    return img;
  }

  const objects = new Map<string, HTMLImageElement>();

  for (const { key } of level.items) {
    objects.set(key, image(url('objects', key)));
  }

  return { background: image(background), objects };
}
