import { Math as PMath, type GameObjects, type Scene } from 'phaser';
import { beamTexture, fogTexture, leafTexture, mist, storm, sway } from '@/game/field/effects/effects';
import { WebMask } from '@/game/field/WebMask/WebMask';
import type { FieldOptions, Level, View } from '@/game/types';

function register(scene: Scene, key: string, canvas: HTMLCanvasElement) {
  const texture = scene.textures.create(key, canvas);

  if (texture === null) {
    throw new Error(`Не удалось создать текстуру ${key}`);
  }

  texture.add('__BASE', 0, 0, 0, canvas.width, canvas.height);

  return texture;
}

function leaves(scene: Scene, { width, height, unit, room }: View) {
  const texture = register(scene, 'leaves', leafTexture());

  for (let i = 0; i < 3; i += 1) {
    texture.add(String(i), 0, i * 64, 0, 64, 64);
  }

  const size = unit * 0.53;

  return scene.add.particles(0, 0, texture, {
    frame: ['0', '1', '2'],
    lifespan: { min: 6200, max: 11500 },
    frequency: 410,
    maxAliveParticles: 30,
    alpha: { min: 0.65, max: 0.96 },
    x: {
      onEmit: () => PMath.FloatBetween(0, width + room.limit),
      onUpdate: (p, _key, t, x) => {
        p.velocityX = unit * 54 * (0.32 + Math.sin(p.life + t * 19));

        return x;
      },
    },
    y: {
      onEmit: () => -size * 48,
      onUpdate: (_p, _key, t) => t * (height + size * 96) - size * 48,
    },
    scaleY: { min: size * 0.5, max: size },
    scaleX: {
      onEmit: () => size,
      onUpdate: (p, _key, t) => p.scaleY * (0.24 + 0.76 * Math.abs(Math.cos(t * 12 + p.life))),
    },
    rotate: {
      onEmit: () => 0,
      onUpdate: (p, _key, t) => p.life % 360 + Math.sin(p.life) * 480 * t + 42 * Math.sin(t * 19),
    },
  }).setDepth(5).fastForward(9000, 50);
}

export class Atmosphere {
  private readonly scene: Scene;
  private readonly level: Level;
  private view!: View;
  private light?: GameObjects.Image;
  private emitter?: GameObjects.Particles.ParticleEmitter;
  private fog: Array<GameObjects.Image> = [];
  private dim?: GameObjects.Rectangle;
  private glow?: GameObjects.Rectangle;
  private mask?: WebMask;
  private web?: GameObjects.Image;
  private dirty = false;
  private elapsed = 0;
  private weather = 0;
  private options!: FieldOptions;

  constructor(scene: Scene, level: Level) {
    this.scene = scene;
    this.level = level;
  }

  get animated() {
    const { fx, flashes, reduced } = this.options;

    return !reduced && (fx.has('sway') || this.emitter !== undefined || this.fog.length > 0 ||
      (this.dim !== undefined && flashes));
  }

  // Keep the CPU mask (and erasures) for the level. Remove the GPU texture
  // when disabled and re-create it if the canvas dimensions change.
  sync(view: View, options: FieldOptions, resize = false) {
    this.view = view;
    this.options = options;
    const { fx, intensity, reduced } = options;
    const { room, height } = view;
    const width = view.width + room.limit;
    const { add, textures } = this.scene;

    if (this.web !== undefined && (resize || !fx.has('web'))) {
      this.web.destroy();
      this.web = undefined;
      textures.remove('web');
    }

    if (this.web === undefined && fx.has('web')) {
      this.mask ??= new WebMask(this.level);
      this.mask.layout(view);
      const texture = register(this.scene, 'web', this.mask.canvas);

      this.web = add.image(room.left, room.top, texture)
        .setOrigin(0).setDisplaySize(room.width, room.height).setDepth(4);

      this.dirty = false;
    }

    if (this.emitter !== undefined && (resize || !fx.has('leaves'))) {
      this.emitter.destroy();
      this.emitter = undefined;
      textures.remove('leaves');
    }

    if (this.emitter === undefined && fx.has('leaves')) {
      this.emitter = leaves(this.scene, view);
    }

    if (this.fog.length === 0 && fx.has('fog')) {
      const texture = register(this.scene, 'fog', fogTexture());
      this.fog = mist(0, width, height, this.level.seed).map(() => add.image(0, 0, texture).setDepth(6));
    } else if (this.fog.length > 0 && !fx.has('fog')) {
      this.fog.forEach((puff) => {
        puff.destroy();
      });

      this.fog = [];
      textures.remove('fog');
    }

    this.web?.setAlpha(0.6 + 0.4 * intensity);
    this.emitter?.setAlpha(intensity).setActive(!reduced);
    const side = Math.max(width, height);

    if (fx.has('storm')) {
      this.dim ??= add.rectangle(0, 0, 1, 1, 0x090d27).setDepth(7);
      this.glow ??= add.rectangle(0, 0, 1, 1, 0xdeeaff).setDepth(8);

      for (const layer of [this.dim, this.glow]) {
        layer.setPosition(width / 2, height / 2).setDisplaySize(side * 1.04, side * 1.04);
      }
    } else if (this.dim !== undefined) {
      this.dim.destroy();
      this.glow?.destroy();
      this.dim = this.glow = undefined;
      this.weather = 0;
    }

    if (fx.has('flashlight')) {
      const centerX = room.left + this.scene.cameras.main.scrollX + room.visible / 2;
      const centerY = room.top + room.height / 2;

      if (this.light === undefined) {
        const texture = register(this.scene, 'beam', beamTexture());
        this.light = add.image(centerX, centerY, texture).setDepth(9);
      } else if (resize) {
        this.aim(centerX, centerY);
      }

      this.light.setDisplaySize(2.12 * side, 2.12 * side);
      this.light.setAlpha(intensity);
    } else if (this.light !== undefined) {
      this.light.destroy();
      this.light = undefined;
      textures.remove('beam');
    }

    this.update(0);
  }

  aim(x: number, y: number) {
    this.light?.setPosition(x, y);
  }

  blocked(x: number, y: number) {
    return this.web !== undefined && this.mask?.blocked(x, y) === true;
  }

  erase(x: number, y: number, prevX?: number, prevY?: number) {
    if (this.web !== undefined && this.mask?.erase(x, y, prevX, prevY) === true) {
      this.dirty = true;
    }
  }

  update(dt: number) {
    const { fx, flashes, intensity, reduced } = this.options;

    if (!reduced) {
      this.elapsed += dt;
    }

    const angle = !reduced && fx.has('sway') ? intensity * sway(this.elapsed, this.view.room) : 0;
    this.scene.cameras.main.setRotation(angle);

    if (this.dirty && this.web !== undefined) {
      this.web.frame.source.update();
      this.dirty = false;
    }

    if (this.fog.length > 0) {
      const { height, room } = this.view;
      const width = this.view.width + room.limit;

      mist(this.elapsed, width, height, this.level.seed).forEach((p, i) => {
        this.fog[i].setPosition(p.x, p.y).setDisplaySize(p.width, p.height)
          .setRotation(p.angle).setAlpha(p.alpha * intensity);
      });
    }

    if (this.dim !== undefined && this.glow !== undefined) {
      if (!reduced) {
        this.weather += dt;
      }

      const flash = flashes && !reduced ? storm(this.weather, this.level.seed) : 0;
      this.dim.setAlpha(0.26 * (1 - flash) * intensity);
      this.glow.setAlpha(0.60 * flash * intensity);
    }
  }
}
