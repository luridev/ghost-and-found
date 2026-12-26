import { AUTO, CANVAS, Core, Game, Renderer, Scale } from 'phaser';
import { SearchScene } from '@/game/field/SearchScene/SearchScene';
import type { Field, FieldRoom } from '@/game/types';

function connect(game: Game, field: HTMLElement, space: HTMLElement): Field {
  const scene = new SearchScene(field, space);
  game.scene.add('search', scene);
  const { events, loop, renderer } = game;
  let active = false;
  let blurred = false;
  let lost = false;
  let paused = false;
  let firstFrame: FieldRoom['ready'] | undefined;

  function blocked() {
    return paused || blurred || lost || document.hidden;
  }

  function leave() {
    firstFrame = undefined;

    if (active) {
      active = false;
      loop.sleep();
      game.scene.stop('search');
    }
  }

  function sync() {
    if (!active) {
      return;
    }

    const stop = blocked();

    if (stop) {
      loop.sleep();

      if (!game.scene.isPaused('search')) {
        game.scene.pause('search');
      }
    } else if (game.scene.isPaused('search')) {
      game.scene.resume('search');
    }

    scene.suspend(stop);
  }

  // Visibility, WebGL recovery and the game's own pause are independent.
  events.on(Core.Events.PAUSE, sync);
  events.on(Core.Events.RESUME, sync);

  events.on(Core.Events.BLUR, () => {
    blurred = true;
    sync();
  });

  events.on(Core.Events.FOCUS, () => {
    blurred = false;
    sync();
  });

  renderer.on(Renderer.Events.LOSE_WEBGL, () => {
    lost = true;
    sync();
  });

  renderer.on(Renderer.Events.RESTORE_WEBGL, () => {
    lost = false;
    sync();
  });

  events.on(Core.Events.POST_RENDER, () => {
    if (active && !blocked() && firstFrame !== undefined) {
      const fade = scene.cameras.main.fadeEffect;

      if (!fade.isRunning || fade.progress > 0) {
        const ready = firstFrame;
        firstFrame = undefined;
        ready();
      }
    }

    if (!active || blocked() || !scene.animated) {
      loop.sleep();
    }
  });

  return {
    renderer: renderer.type === CANVAS ? 'canvas' : 'webgl',
    show(room) {
      leave();
      firstFrame = room.ready;
      active = true;
      paused = false;
      game.scene.start('search', room);
      sync();
    },
    pause(value) {
      paused = value;
      sync();
    },
    configure(options) {
      if (active) {
        scene.configure(options);
      }
    },
    leave,
    destroy() {
      leave();
      game.destroy(true);
      // Phaser handles pending destruction at the start of its next frame.
      loop.wake();
    },
  };
}

export function createField(field: HTMLElement, space: HTMLElement, renderer: 'auto' | 'webgl' | 'canvas'): Promise<Field> {
  return new Promise<Field>((resolve, reject) => {
    new Game({
      // AUTO also falls back to Canvas if driver initialization fails after feature detection.
      type: renderer === 'canvas' ? CANVAS : AUTO,
      parent: field,
      width: field.clientWidth,
      height: field.clientHeight,
      scale: { mode: Scale.NONE },
      backgroundColor: '#121323',
      render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
      audio: { noAudio: true },
      // Window-wide input would also forward touches on the HUD into the scene.
      input: { keyboard: false, windowEvents: false, touch: { capture: false } },
      fps: { target: 60, limit: 60 },
      callbacks: { postBoot: (game) => {
        try {
          resolve(connect(game, field, space));
        } catch (error) {
          game.destroy(true);
          reject(new Error('Ошибка запуска Phaser', { cause: error }));
        }
      } },
      autoFocus: false,
      banner: false,
    });
  });
}
