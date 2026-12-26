import { storage } from '@/game/config';
import type { Preferences, Progress } from '@/game/types';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(read(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The current game remains playable when storage is denied or full.
  }
}

export function loadProgress(humans: ReadonlyArray<string>): Progress {
  // The emoji version stored a decimal string, without any character history.
  const stored = read(storage.saved);
  const count = stored !== null && /^(0|[1-9]\d*)$/.test(stored) ? Number(stored) : 0;
  const saved = Number.isSafeInteger(count) && count < Number.MAX_SAFE_INTEGER ? count : 0;
  const ids = readJson(storage.unlocked);
  const known = new Set(humans);
  const unlocked = new Set<string>();

  if (Array.isArray(ids)) {
    for (const id of ids) {
      if (typeof id === 'string' && known.has(id)) {
        unlocked.add(id);
      }
    }
  }

  return { saved: Math.max(saved, unlocked.size), unlocked };
}

export function saveProgress(progress: Progress): void {
  write(storage.saved, String(progress.saved));
  write(storage.unlocked, JSON.stringify([...progress.unlocked]));
}

export function defaults(reduced: boolean): Preferences {
  return { music: true, volume: 0.4, motion: true, intensity: 1, flashes: !reduced };
}

export function normalize(data: unknown, reduced: boolean): Preferences {
  const clean = defaults(reduced);

  if (data === null || typeof data !== 'object') {
    return clean;
  }

  for (const key of ['motion', 'flashes', 'music'] as const) {
    const value: unknown = Reflect.get(data, key);

    if (typeof value === 'boolean') {
      clean[key] = value;
    }
  }

  for (const key of ['volume', 'intensity'] as const) {
    const value: unknown = Reflect.get(data, key);

    if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = Math.max(key === 'volume' ? 0 : 0.1, Math.min(1, value));
    }
  }

  return clean;
}

export function loadPreferences(reduced: boolean): Preferences {
  return normalize(readJson(storage.settings), reduced);
}

export function savePreferences(preferences: Preferences): void {
  write(storage.settings, JSON.stringify(preferences));
}
