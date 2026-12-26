import { surface } from '@/game/field/effects/effects';
import { side, half } from '@/game/field/Silk/config';
import { Silk } from '@/game/field/Silk/Silk';
import { webAnchors } from '@/game/field/webAnchors/webAnchors';
import { random } from '@/game/random/random';
import type { Patch } from '@/game/field/WebMask/types';
import type { Level, View } from '@/game/types';

function drawWeb(seed: number) {
  const rng = random(seed);
  const c = surface(side, side);
  c.translate(half, half);
  const haze = c.createRadialGradient(0, 0, 0, 0, 0, half);
  haze.addColorStop(0, '#d7e8ff40');
  haze.addColorStop(0.7, '#c6dbec25');
  haze.addColorStop(1, '#edf9ff00');
  c.fillStyle = haze;
  c.fillRect(-half, -half, side, side);

  const rays = Array.from({ length: 19 }, (_, i) => {
    const a = (i + rng() * 0.49) * 2 * Math.PI / 19;
    const r = (0.83 + rng() * 0.17) * half;

    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });

  c.shadowBlur = 3;
  c.shadowColor = '#101630aa';
  c.beginPath();

  for (const ray of rays) {
    c.moveTo(0, 0);
    c.lineTo(ray.x, ray.y);
  }

  c.lineWidth = 2.4;
  c.strokeStyle = '#e6f4ffe0';
  c.stroke();

  for (let ring = 1; ring <= 11; ring += 1) {
    const points = rays.map((ray) => {
      const f = (ring + rng() * 0.36) / 12;

      return { x: ray.x * f, y: ray.y * f };
    });

    for (let i = 0; i < rays.length; i += 1) {
      const p = points[i], q = points[(i + 1) % points.length];

      if (ring > 7 && rng() < 0.13) {
        continue;
      }

      c.beginPath();
      c.moveTo(p.x, p.y);
      const sag = 0.42 + rng() * 0.055;
      c.quadraticCurveTo((p.x + q.x) * sag, (p.y + q.y) * sag, q.x, q.y);
      c.lineWidth = 1.1 + rng() * 1.4;
      c.strokeStyle = `rgba(230,242,255,${0.43 + rng() * 0.51})`;
      c.stroke();

      if (rng() < 0.2) {
        c.beginPath();
        c.arc(p.x, p.y, 1 + rng() * 2.5, 0, 2 * Math.PI);
        c.fillStyle = '#effaff';
        c.fill();
      }
    }
  }

  c.shadowBlur = 0;
  c.globalCompositeOperation = 'destination-out';
  c.lineCap = 'round';
  c.strokeStyle = '#000';

  return c;
}

export class WebMask {
  readonly canvas: HTMLCanvasElement;
  private readonly patches: Array<Patch>;
  private room!: View['room'];

  constructor(level: Level) {
    this.canvas = document.createElement('canvas');

    this.patches = webAnchors(level).map((index, i) =>
      ({ silk: new Silk(index), image: drawWeb(level.seed + i * 19 + level.index) }));
  }

  layout(view: View) {
    this.room = view.room;
    const scale = Math.min(1, 1280 / this.room.width);
    this.canvas.width = Math.round(this.room.width * scale);
    this.canvas.height = Math.round(this.room.height * scale);

    for (const patch of this.patches) {
      patch.silk.layout(view);
    }

    this.paint();
  }

  blocked(x: number, y: number) {
    return this.patches.some((p) => p.silk.blocked(x, y));
  }

  erase(x: number, y: number, px = x, py = y) {
    let changed = false;

    for (const { silk, image } of this.patches) {
      const stroke = silk.erase(x, y, px, py);

      if (stroke === undefined) {
        continue;
      }

      image.beginPath();

      if (stroke.dx === 0 && stroke.dy === 0) {
        // A tap or Enter has no line segment to cap.
        image.arc(stroke.x, stroke.y, stroke.radius, 0, 2 * Math.PI);
        image.fill();
      } else {
        image.lineWidth = 2 * stroke.radius;
        image.moveTo(stroke.x, stroke.y);
        image.lineTo(stroke.x + stroke.dx, stroke.y + stroke.dy);
        image.stroke();
      }

      changed = true;
    }

    if (changed) {
      this.paint();
    }

    return changed;
  }

  private paint() {
    const c = this.canvas.getContext('2d');

    if (c === null) {
      throw new Error('Canvas 2D недоступен');
    }

    c.resetTransform();
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.scale(this.canvas.width / this.room.width, this.canvas.height / this.room.height);
    c.translate(-this.room.left, -this.room.top);

    for (const { silk: { x, y, radius }, image } of this.patches) {
      c.drawImage(image.canvas, x - radius, y - radius, radius * 2, radius * 2);
    }
  }
}
