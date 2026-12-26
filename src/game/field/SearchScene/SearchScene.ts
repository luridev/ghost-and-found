import { Cameras, Geom, Scene, Scenes } from 'phaser';
import { durations } from '@/game/config';
import { Atmosphere } from '@/game/field/Atmosphere/Atmosphere';
import { frameSize, inkSize } from '@/game/field/config';
import { backdrop } from '@/game/field/effects/effects';
import { Gesture } from '@/game/field/Gesture/Gesture';
import { paintAtlas } from '@/game/field/paintAtlas/paintAtlas';
import { clampScroll, reveal, scrollForCenter, visibleCenter } from '@/game/field/scroll/scroll';
import { arrange } from '@/game/generateLevel/generateLevel';
import type { GameObjects, Input } from 'phaser';
import type { Sprite, Press, Placement } from '@/game/field/SearchScene/types';
import type { FieldOptions, FieldRoom, Level, View } from '@/game/types';

export class SearchScene extends Scene {
  private readonly field: HTMLElement;
  private readonly space: HTMLElement;
  private level!: Level;
  private options!: FieldOptions;
  private accept!: FieldRoom['collect'];
  private label!: FieldRoom['label'];
  private view!: View;
  private room!: Sprite;
  private backdrop!: Sprite;
  private center = 0.5;
  private atmosphere?: Atmosphere;
  private ring!: GameObjects.Arc;
  private selected?: Sprite;
  private aim?: Input.Pointer;
  private press?: Press;
  private readonly items = new Map<Sprite, Placement>();
  private motionUntil = 0;
  private layoutKey = '';

  constructor(field: HTMLElement, space: HTMLElement) {
    super('search');
    this.field = field;
    this.space = space;
  }

  get animated() {
    return this.motionUntil > performance.now() || this.tweens.tweens.length > 0 ||
      this.cameras.main.fadeEffect.isRunning || this.atmosphere?.animated === true;
  }

  create({ level, art, options, collect, label }: FieldRoom) {
    this.level = level;
    this.options = options;
    this.accept = collect;
    this.label = label;
    this.layoutKey = '';
    this.center = 0.5;
    this.motionUntil = 0;
    const dom = new AbortController();
    const { signal } = dom;

    const observer = new ResizeObserver(() => {
      this.layout();
    });

    // Install cleanup before creating textures, so a failed start can be retried.
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      dom.abort();
      observer.disconnect();
      this.items.clear();
      this.press = this.aim = this.selected = this.atmosphere = undefined;
      this.sys.settings.data = {};

      // Phaser owns the display list and tweens, but its texture manager is global.
      for (const key of ['room', 'backdrop', 'items', 'fog', 'beam', 'leaves', 'web']) {
        if (this.textures.exists(key)) {
          this.textures.remove(key);
        }
      }
    });

    this.textures.addImage('room', art.background);
    this.textures.addCanvas('backdrop', backdrop(art.background));
    this.backdrop = this.add.image(0, 0, 'backdrop');
    const atlas = paintAtlas(this, level.items, art);
    this.room = this.add.image(0, 0, 'room');

    level.items.forEach((item, index) => {
      const circle = new Geom.Circle(frameSize / 2, frameSize / 2, frameSize / 2);

      const sprite = this.add.image(0, 0, atlas, String(index))
        .setName(item.key).setAngle(item.rotation).setDepth(item.target ? 2 : 1)
        .setInteractive({
          hitArea: circle,
          hitAreaCallback: (_: Geom.Circle, x: number, y: number) => circle.contains(x, y),
          useHandCursor: true,
        });

      this.items.set(sprite, { index, circle });
    });

    this.ring = this.add.circle(0, 0, 1).setDepth(3).setVisible(false);
    this.atmosphere = new Atmosphere(this, level);

    // The camera matrix includes this frame's scroll and sway only at pre-render.
    this.cameras.main.on(Cameras.Scene2D.Events.PRE_RENDER, () => {
      if (this.options.fx.has('flashlight') && this.aim !== undefined && this.selected === undefined) {
        this.aim.updateWorldPoint(this.cameras.main);
        this.atmosphere?.aim(this.aim.worldX, this.aim.worldY);
      }
    });

    this.input.on('pointerdown', (p: Input.Pointer, items: Array<Sprite>) => {
      this.down(p, items);
    })
      .on('pointermove', (p: Input.Pointer) => {
        this.move(p);
      })
      .on('pointerup', (p: Input.Pointer, items: Array<Sprite>) => {
        this.up(p, items);
      })
      .on('pointerupoutside', () => {
        this.press = undefined;
      })
      .on('gameobjectover', (p: Input.Pointer, sprite: Sprite) => {
        this.hover(p, sprite, true);
      })
      .on('gameobjectout', (p: Input.Pointer, sprite: Sprite) => {
        this.hover(p, sprite, false);
      });

    this.field.addEventListener('keydown', (event) => {
      this.key(event);
    }, { signal });

    this.field.addEventListener('blur', () => {
      this.press = undefined;
      this.highlight();
    }, { signal });

    const cancel = () => {
      this.press = undefined;
    };

    // Suppress synthetic mouse clicks after a touch. Phaser's blanket capture
    // also calls preventDefault on touchcancel, which cannot be cancelled.
    this.game.canvas.addEventListener('touchstart', (event) => {
      if (event.cancelable) {
        event.preventDefault();
      }
    }, { signal, passive: false });

    this.game.canvas.addEventListener('mouseleave', cancel, { signal });
    this.game.canvas.addEventListener('pointercancel', cancel, { signal });
    this.game.canvas.addEventListener('touchcancel', cancel, { signal });
    window.addEventListener('blur', cancel, { signal });
    observer.observe(this.space);
    observer.observe(this.field);

    window.addEventListener('resize', () => {
      this.layout();
    }, { signal });

    this.tweens.setLagSmooth(100, 17);
    this.layout(false);

    if (!options.reduced) {
      this.cameras.main.fadeIn(durations.appear, 18, 19, 35);
    }
  }

  configure(options: FieldOptions) {
    this.press = undefined;
    this.options = options;
    this.atmosphere?.sync(this.view, options);

    if (options.reduced) {
      this.cameras.main.fadeEffect.reset();
    }

    this.redraw(true);
  }

  suspend(paused: boolean) {
    this.input.enabled = !paused;
    this.press = undefined;

    if (!paused) {
      this.redraw();
    }
  }

  override update(_time: number, delta: number) {
    this.atmosphere?.update(delta);
  }

  private redraw(resize = false) {
    const loop = this.game.loop;

    // A paused scene still renders its frozen display list after a resize.
    if (!loop.running && (this.input.enabled || resize) && loop.started && !document.hidden) {
      loop.resetDelta();
      loop.wake();
    }
  }

  private layout(redraw = true) {
    const field = this.field.getBoundingClientRect();
    const space = this.space.getBoundingClientRect();

    if (field.width === 0 || space.height === 0 || this.atmosphere === undefined) {
      return;
    }

    const key = [field.left, field.top, field.width, field.height, space.left, space.top,
      space.width, space.height, devicePixelRatio].join('/');

    if (key === this.layoutKey) {
      return;
    }

    this.layoutKey = key;
    this.aim = this.press = undefined;
    this.view = arrange(this.level.items, field, space, devicePixelRatio);
    const { width, height, dpr, placements, room } = this.view;

    if (this.scale.width !== width || this.scale.height !== height) {
      this.scale.resize(width, height);
    } else {
      this.scale.refresh();
    }

    // Cover the wide viewport with the original art. Reserve a small overhang for camera roll.
    const wide = room.width > room.height;
    const size = wide ? width + height * 0.03 : room.width;
    const centerX = wide ? width / 2 : room.left + room.width / 2;
    const centerY = room.top + room.height / 2 - Math.max(0, size - height) * 0.1;
    this.room.setPosition(centerX, centerY).setDisplaySize(size, size);

    const bleed = Math.max(width + room.limit, height) * 1.05;
    this.backdrop.setPosition((width + room.limit) / 2, height / 2).setDisplaySize(bleed, bleed);
    this.cameras.main.scrollX = scrollForCenter(room, this.center);
    this.atmosphere.sync(this.view, this.options, true);

    for (const [sprite, { index, circle }] of this.items) {
      const placement = placements[index];
      this.tweens.killTweensOf(sprite);
      sprite.setPosition(placement.x, placement.y).setScale(placement.size / inkSize);
      circle.radius = placement.radius / sprite.scale;
    }

    if (this.selected !== undefined) {
      this.highlight(this.selected);
    }

    this.ring.setStrokeStyle(2 * dpr, 0xf4afff);

    // The initial wake belongs to show(), after Scene.create has completed.
    if (redraw) {
      this.redraw(true);
    }
  }

  private hover(pointer: Input.Pointer, sprite: Sprite, over: boolean) {
    const index = this.items.get(sprite)?.index;

    if (pointer.wasTouch || this.options.reduced || index === undefined) {
      return;
    }

    this.tweens.killTweensOf(sprite);

    this.tweens.add({
      targets: sprite,
      scale: this.view.placements[index].size / inkSize * (over ? 1.06 : 1),
      duration: 150,
      ease: 'Sine.easeOut',
    });

    this.redraw();
  }

  private down(p: Input.Pointer, items: Array<Sprite>) {
    const item = items.at(0);

    if (this.press !== undefined || p.button !== 0 || this.atmosphere === undefined) {
      return;
    }

    this.field.focus({ preventScroll: true });
    this.highlight();
    this.aim = p;
    const { worldX: x, worldY: y } = p;
    const gesture = new Gesture(p.x, p.y, this.view.dpr, this.atmosphere.blocked(x, y));
    this.press = { pointer: p, item, gesture, x, y };

    if (gesture.kind === 'wipe') {
      this.atmosphere.erase(x, y);
    }

    this.redraw();
  }

  private move(p: Input.Pointer) {
    const press = this.press;

    if (press !== undefined && p !== press.pointer) {
      return;
    }

    if (this.selected !== undefined) {
      this.highlight();
    }

    this.aim = p;

    if (press !== undefined) {
      const dx = press.gesture.move(p.x, p.y);

      if (press.gesture.kind === 'wipe') {
        this.atmosphere?.erase(p.worldX, p.worldY, press.x, press.y);
        press.x = p.worldX;
        press.y = p.worldY;
      } else if (dx !== 0 && this.view.room.limit > 0) {
        const camera = this.cameras.main;
        camera.scrollX = clampScroll(this.view.room, camera.scrollX - dx);
        this.center = visibleCenter(this.view.room, camera.scrollX);
      }
    }

    if (this.options.fx.has('flashlight') || (press !== undefined && press.gesture.kind !== 'tap')) {
      // Keep the frame limiter in phase between closely spaced move events.
      // After a short idle period the scene goes back to sleep.
      this.motionUntil = performance.now() + 65;
      this.redraw();
    }
  }

  private up(p: Input.Pointer, items: Array<Sprite>) {
    const item = items.at(0);
    const press = this.press;

    if (p !== press?.pointer) {
      return;
    }

    if (!p.wasCanceled && p.button === 0) {
      this.move(p);

      if (press.gesture.kind === 'tap' && item !== undefined && press.item === item) {
        this.collect(item);
      }
    }

    this.press = undefined;
  }

  private highlight(sprite?: Sprite) {
    this.selected = sprite;
    this.ring.setVisible(sprite !== undefined);
    this.label(sprite?.name);

    if (sprite !== undefined) {
      this.aim = undefined;
      const radius = sprite.displayWidth * 0.53;
      const { room } = this.view;
      const camera = this.cameras.main;
      camera.scrollX = reveal(room, camera.scrollX, sprite.x, radius);

      if (room.limit > 0) {
        this.center = visibleCenter(room, camera.scrollX);
      }

      this.ring.setPosition(sprite.x, sprite.y).setRadius(radius);
      this.atmosphere?.aim(sprite.x, sprite.y);
    }

    this.redraw();
  }

  private key(event: KeyboardEvent) {
    if (!this.input.enabled) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();

      if (this.selected !== undefined && !event.repeat) {
        this.collect(this.selected);
      }
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      const all = [...this.items.keys()].sort((a, b) => a.y - b.y);
      const dir = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
      const i = this.selected !== undefined ? all.indexOf(this.selected) : dir === 1 ? -1 : 0;
      this.highlight(all[(i + dir + all.length) % all.length]);
    }
  }

  private collect(sprite: Sprite) {
    if (this.atmosphere?.blocked(sprite.x, sprite.y) === true) {
      this.atmosphere.erase(sprite.x, sprite.y);
      this.redraw();

      return;
    }

    if (!this.items.has(sprite) || !this.accept(sprite.name)) {
      return;
    }

    this.items.delete(sprite);
    this.highlight();
    sprite.disableInteractive();
    this.tweens.killTweensOf(sprite);

    if (this.options.reduced) {
      sprite.destroy();
    } else {
      this.tweens.add({
        targets: sprite,
        scale: sprite.scale * 0.3,
        y: sprite.y - sprite.displayHeight / 4,
        alpha: 0,
        ease: 'Sine.easeIn',
        duration: durations.exit,
        onComplete: () => {
          sprite.destroy();
        },
      });
    }

    this.redraw();
  }
}
