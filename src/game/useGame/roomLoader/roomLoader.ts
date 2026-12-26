import { loadArt } from '@/game/assets/assets';
import type { Field, FieldRoom, Level } from '@/game/types';

function waitForLayout(field: HTMLElement, space: HTMLElement, signal: AbortSignal): Promise<void> {
  const hasSize = () => [field, space].every((node) => node.clientWidth > 0 && node.clientHeight > 0);

  if (hasSize()) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const observer = new ResizeObserver(() => {
      if (!hasSize()) {
        return;
      }

      observer.disconnect();
      signal.removeEventListener('abort', cancel);
      resolve();
    });

    function cancel() {
      observer.disconnect();
      reject(new DOMException('Room closed', 'AbortError'));
    }

    signal.addEventListener('abort', cancel, { once: true });
    observer.observe(space);
    observer.observe(field);
  });
}

export function roomLoader(field: HTMLElement, space: HTMLElement, renderer: 'canvas' | 'webgl' | 'auto') {
  let engine: Field | undefined;
  let boot: Promise<Field> | undefined;
  const lifetime = new AbortController();

  async function start() {
    try {
      const { createField } = await import('@/game/field/createField/createField');
      lifetime.signal.throwIfAborted();
      const game = await createField(field, space, renderer);

      if (lifetime.signal.aborted) {
        game.destroy();
      } else {
        engine = game;
      }

      return game;
    } catch (error) {
      boot = undefined;
      throw error;
    }
  }

  return {
    async load(level: Level, signal: AbortSignal, room: () => Omit<FieldRoom, 'art' | 'level'>) {
      await waitForLayout(field, space, signal);
      signal.throwIfAborted();
      boot ??= start();
      const [game, art] = await Promise.all([boot, loadArt(level, signal)]);
      signal.throwIfAborted();
      await waitForLayout(field, space, signal);
      signal.throwIfAborted();
      game.show({ level, art, ...room() });
    },
    get engine() {
      return engine;
    },
    destroy() {
      lifetime.abort();
      engine?.destroy();
    },
  };
}
