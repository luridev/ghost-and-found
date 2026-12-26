import { swayMargin } from '@/game/field/effects/effects';
import { side, half } from '@/game/field/Silk/config';
import type { View } from '@/game/types';

const cells = 128;

// Local space belongs to the web, not the viewport. Changes to the camera or
// a reflow of the props only change how these persistent patches are projected.
export class Silk {
  x = 0;
  y = 0;
  radius = 1;
  private brush = 0;
  private readonly index: number;
  private readonly silk = new Uint8Array(cells * cells);

  constructor(index: number) {
    this.index = index;

    for (let k = 0; k < this.silk.length; k += 1) {
      const x = (k % cells + 0.5) / cells - 0.5;
      const y = (Math.floor(k / cells) + 0.5) / cells - 0.5;
      this.silk[k] = Number(x * x + y * y < 0.40 ** 2);
    }
  }

  layout(view: View) {
    const p = view.placements[this.index];
    const { left, top, width, height } = view.room;
    // Keep the cleared centre on its prop when resizing between square and wide rooms.
    const edge = Math.min(p.x - left, left + width - p.x, p.y - top, top + height - p.y);
    this.radius = Math.min(height * 0.2, edge - swayMargin(view.room));
    this.x = p.x;
    this.y = p.y;
    this.brush = Math.max(26 * view.dpr, 0.195 * this.radius);
  }

  blocked(x: number, y: number) {
    const i = Math.floor(cells * (0.5 + (x - this.x) / (2 * this.radius)));
    const j = Math.floor(cells * (0.5 + (y - this.y) / (2 * this.radius)));

    return i >= 0 && j >= 0 && i < cells && j < cells && this.silk[j * cells + i] === 1;
  }

  erase(x: number, y: number, px: number, py: number) {
    const r = this.radius + this.brush;

    if (Math.min(x, px) > this.x + r || Math.max(x, px) < this.x - r ||
        Math.min(y, py) > this.y + r || Math.max(y, py) < this.y - r) {
      return undefined;
    }

    const scale = half / this.radius;
    const u = (px - this.x) * scale, v = (py - this.y) * scale;
    const dx = (x - px) * scale, dy = (y - py) * scale;
    const b = this.brush * scale;

    // Distance to the entire segment handles both taps and sparse touch events.
    // Avoid reading back pixels from a GPU canvas on every pointermove.
    const length = dx * dx + dy * dy;
    const step = side / cells;
    const start = (a: number) => Math.max(0, Math.floor((a - b + half) / step));
    const end = (a: number) => Math.min(cells, Math.ceil((a + b + half) / step));

    for (let j = start(Math.min(v, v + dy)); j < end(Math.max(v, v + dy)); j += 1) {
      for (let i = start(Math.min(u, u + dx)); i < end(Math.max(u, u + dx)); i += 1) {
        const ax = (i + 0.5) * step - half - u, ay = (j + 0.5) * step - half - v;
        const t = length !== 0 ? Math.min(1, Math.max(0, (ax * dx + ay * dy) / length)) : 0;

        if ((ax - t * dx) ** 2 + (ay - t * dy) ** 2 <= b * b) {
          this.silk[j * cells + i] = 0;
        }
      }
    }

    return { x: u, y: v, dx, dy, radius: b };
  }
}
