import { computed, inject, nextTick, onMounted, onScopeDispose, provide, ref, shallowRef, watch, type InjectionKey, type ShallowRef } from 'vue';
import { catalogue } from '@/game/assets/assets';
import { collectItem } from '@/game/collectItem/collectItem';
import { durations } from '@/game/config';
import { generateLevel } from '@/game/generateLevel/generateLevel';
import { Music } from '@/game/Music/Music';
import { defaults, loadPreferences, loadProgress, normalize, savePreferences, saveProgress } from '@/game/progress/progress';
import { prepareSkin, url } from '@/game/skin/skin';
import { names } from '@/game/text/text';
import { debugOptions } from '@/game/useGame/debug/debug';
import { roomLoader } from '@/game/useGame/roomLoader/roomLoader';
import type { Action, Actions, Catalogue, Effect, FieldOptions, Level, Preferences, Screen, Search, Snapshot } from '@/game/types';

const commands: InjectionKey<Actions> = Symbol('game');

export function useActions(): Actions {
  const actions = inject(commands);

  if (actions === undefined) {
    throw new Error('Game is not mounted');
  }

  return actions;
}

export function useGame(
  field: Readonly<ShallowRef<HTMLElement | null>>,
  space: Readonly<ShallowRef<HTMLElement | null>>,
) {
  const screen = ref<Screen>('loading');
  const panel = ref(false);
  const portrait = ref('');
  const catalog = shallowRef<Catalogue>({ objects: [], backgrounds: [], ghosts: [], humans: [], music: [] });
  const level = shallowRef<Level>();
  const search = shallowRef<Search>({ found: [], progress: { saved: 0, unlocked: new Set() } });
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = ref(systemMotion.matches);
  const preferences = shallowRef(loadPreferences(reduced.value));
  const debug = import.meta.env.DEV ? debugOptions() : undefined;
  const seed = debug?.seed ?? Math.floor(Math.random() * 4294967296);
  const manual = shallowRef<Array<Effect> | undefined>(debug?.manual);
  const completed = computed(() => search.value.found.length === level.value?.targets.length);

  const options = computed<FieldOptions>(() => ({
    reduced: reduced.value || !preferences.value.motion,
    flashes: !reduced.value && preferences.value.flashes,
    intensity: preferences.value.intensity,
    fx: new Set(manual.value ?? (reduced.value ? [] : level.value?.auto)),
  }));

  const lifetime = new AbortController();
  let active = new AbortController();
  let loader: ReturnType<typeof roomLoader> | undefined;
  let music: Music | undefined;
  let previous: Level | undefined;
  let retry: () => Promise<void> = initialize;
  let victoryTimer: number | undefined;
  let defaultLabel = '';

  const s = computed<Snapshot>(() => ({
    screen: screen.value,
    level: level.value,
    catalog: catalog.value,
    portrait: portrait.value,
    ...search.value.progress,
    found: search.value.found,
    preferences: preferences.value,
    motion: !options.value.reduced,
    rescuing: completed.value && screen.value === 'playing',
    panel: panel.value,
    seed,
    renderer: loader?.engine?.renderer ?? '',
    fx: options.value.fx,
    automatic: manual.value === undefined,
  }));

  function change(patch: Partial<Preferences>) {
    preferences.value = normalize({ ...preferences.value, ...patch }, reduced.value);
    savePreferences(preferences.value);
    music?.configure(preferences.value);
  }

  function label(key?: string) {
    field.value?.setAttribute('aria-label', key !== undefined ? names[key] ?? key.replaceAll('-', ' ') : defaultLabel);
  }

  function resetRoom() {
    active.abort();
    window.clearTimeout(victoryTimer);
    loader?.engine?.leave();
    level.value = undefined;
    search.value = { found: [], progress: search.value.progress };
    label();
  }

  function home() {
    resetRoom();
    portrait.value = '';
    screen.value = 'menu';
  }

  function collect(key: string): boolean {
    if (screen.value !== 'playing' || panel.value || level.value === undefined) {
      return false;
    }

    const updated = collectItem(search.value, level.value, key);

    if (updated === search.value) {
      return false;
    }

    search.value = updated;

    if (updated.found.length === level.value.targets.length) {
      saveProgress(updated.progress);

      victoryTimer = window.setTimeout(() => {
        screen.value = 'victory';
      }, options.value.reduced ? 0 : durations.exit + durations.rescue);
    }

    return true;
  }

  async function begin(refresh = false) {
    resetRoom();
    active = new AbortController();
    const { signal } = active;
    screen.value = 'loading';

    try {
      if (refresh) {
        const updated = await catalogue(signal);

        if (signal.aborted) {
          return;
        }

        catalog.value = updated;
      }

      const next = generateLevel(catalog.value, seed, reduced.value, previous, debug?.count);

      if (loader === undefined) {
        throw new Error('Missing game area');
      }

      await loader.load(next, signal, () => {
        level.value = next;

        return {
          options: options.value,
          ready() {
            if (signal.aborted) {
              return;
            }

            previous = next;
            screen.value = 'playing';
          },
          collect: (key) => !signal.aborted && collect(key),
          label(key) {
            if (!signal.aborted) {
              label(key);
            }
          },
        };
      });
    } catch {
      if (signal.aborted) {
        return;
      }

      resetRoom();
      retry = () => begin(true);
      screen.value = 'error';
    }
  }

  async function initialize() {
    screen.value = 'loading';
    const { signal } = lifetime;

    try {
      const [data] = await Promise.all([catalogue(signal), prepareSkin()]);

      if (signal.aborted) {
        return;
      }

      catalog.value = data;
      search.value = { found: [], progress: loadProgress(data.humans) };

      music = new Music(data.music.map((key) => url('music', key)), preferences.value, () => {
        change({ music: false });
      });

      if (debug?.skip === true) {
        await begin();
      } else {
        screen.value = 'menu';
      }
    } catch {
      if (!signal.aborted) {
        screen.value = 'error';
      }
    }
  }

  function act(action: Action) {
    if (panel.value) {
      if (action === 'back' || action === 'effects') {
        panel.value = false;
      }

      return;
    }

    if (action === 'music' && (screen.value === 'menu' || screen.value === 'playing')) {
      change({ music: !preferences.value.music });

      return;
    }

    switch (screen.value) {
      case 'menu':
        if (action === 'play') {
          void begin();
        } else if (action === 'settings' || action === 'collection') {
          screen.value = action;
        }

        break;
      case 'collection':
        if (action === 'back') {
          home();
        } else if (action.startsWith('human:')) {
          const key = catalog.value.humans[Number(action.slice(6))];

          if (search.value.progress.unlocked.has(key)) {
            portrait.value = key;
            screen.value = 'portrait';
          }
        }

        break;
      case 'portrait':
        if (action === 'back') {
          screen.value = 'collection';
        }

        break;
      case 'settings':
        if (action === 'back') {
          screen.value = level.value !== undefined ? 'playing' : 'menu';
        } else if (action === 'defaults') {
          change(defaults(reduced.value));
        }

        break;
      case 'playing':
        if (completed.value) {
          return;
        }

        if (action === 'settings') {
          screen.value = 'settings';
        } else if (action === 'leave' || action === 'back') {
          screen.value = 'confirm';
        } else if (import.meta.env.DEV && action === 'effects') {
          panel.value = true;
        }

        break;
      case 'confirm':
        if (action === 'back') {
          screen.value = 'playing';
        } else if (action === 'confirm') {
          home();
        }

        break;
      case 'victory':
        if (action === 'home' || action === 'back') {
          home();
        } else if (action === 'next') {
          void begin();
        }

        break;
      case 'error':
      case 'loading':
        if (action === 'back' && catalog.value.objects.length > 0) {
          home();
        } else if (screen.value === 'error' && action === 'retry') {
          void retry();
        }

        break;
    }
  }

  provide(commands, {
    act,
    change,
    select(value) {
      if (import.meta.env.DEV) {
        manual.value = value === 'auto' ? undefined : value;
      }
    },
  });

  watch(options, (value) => loader?.engine?.configure(value));

  watch([screen, panel, field], async () => {
    const node = field.value;

    if (node === null) {
      return;
    }

    const playing = screen.value === 'playing' && !panel.value;
    node.inert = !playing;
    node.style.visibility = level.value !== undefined && screen.value !== 'loading' ? 'visible' : 'hidden';

    if (screen.value !== 'loading') {
      loader?.engine?.pause(!playing);
    }

    if (playing) {
      await nextTick();
      node.focus({ preventScroll: true });
    }
  }, { flush: 'post' });

  onMounted(() => {
    const { signal } = lifetime;

    if (field.value === null || space.value === null) {
      throw new Error('Missing game area');
    }

    defaultLabel = field.value.getAttribute('aria-label') ?? '';
    loader = roomLoader(field.value, space.value, debug?.renderer ?? 'auto');

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.repeat && !event.defaultPrevented) {
        event.preventDefault();
        act('back');
      }
    }, { signal });

    systemMotion.addEventListener('change', () => {
      reduced.value = systemMotion.matches;
    }, { signal });

    void initialize();
  });

  onScopeDispose(() => {
    active.abort();
    lifetime.abort();
    window.clearTimeout(victoryTimer);
    music?.destroy();
    loader?.destroy();
  });

  return { s };
}
