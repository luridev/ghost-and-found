import { effects, levelLimits } from '@/game/config';
import { swayMargin } from '@/game/field/effects/effects';
import { random } from '@/game/random/random';
import { requests, thanks } from '@/game/text/text';
import type { Bounds, Catalogue, Effect, Item, Level, View } from '@/game/types';

const layoutHeight = 600;

// Resolve overlaps in room coordinates. Panning and device density do not affect the layout.
function settle(items: Array<Item>, width: number, unit: number, margin: number) {
  // Always allow for maximum camera roll, so toggling it never moves props.
  const positions = items.map((p) => {
    const size = Math.max(p.target ? 30 : 18, 56 * unit * p.scale);
    const a = p.rotation * Math.PI / 180;
    const extent = size * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) * 0.5;
    const pad = 14 * unit + margin + extent;

    return {
      x: pad + p.x * (width - 2 * pad),
      y: pad + p.y * (layoutHeight - 2 * pad),
      pad,
      size,
    };
  });

  // Settle targets first. Decoys may overlap at high density but can never
  // displace a target or win a hit test against one.
  const ordered = positions.slice().reverse();

  for (let i = 0; i < ordered.length; i += 1) {
    const p = ordered[i];
    const target = items[items.length - 1 - i].target;

    for (let pass = 0; pass < 10; pass += 1) {
      let moved = false;

      for (let j = 0; j < i; j += 1) {
        const q = ordered[j];
        const gap = target ? Math.max(46, (p.size + q.size) * 0.65) : (p.size + q.size) * 0.45;
        const x = p.x - q.x, y = p.y - q.y;

        if (x * x + y * y >= gap * gap) {
          continue;
        }

        const angle = Math.atan2(y, x);
        p.x = Math.min(width - p.pad, Math.max(p.pad, q.x + gap * Math.cos(angle)));
        p.y = Math.min(layoutHeight - p.pad, Math.max(p.pad, q.y + gap * Math.sin(angle)));
        moved = true;
      }

      if (!moved) {
        break;
      }
    }

    // A clamped target can get stuck behind a neighbour at the edge.
    if (target && i > 0) {
      const score = (x: number, y: number) => Math.min(...ordered.slice(0, i).map((q) =>
        Math.hypot(x - q.x, y - q.y) / Math.max(46, (p.size + q.size) * 0.65)));

      let best = score(p.x, p.y);

      if (best < 0.96) {
        for (let k = 0; k < 80; k += 1) {
          const x = p.pad + (width - 2 * p.pad) * (k % 10) / 9;
          const y = p.pad + (layoutHeight - 2 * p.pad) * Math.floor(k / 10) / 7;
          const s = score(x, y);

          if (s > best) {
            best = s;
            p.x = x;
            p.y = y;
          }
        }
      }
    }
  }

  return positions;
}

export function generateLevel(c: Catalogue, seed: number, reduced: boolean,
  previous?: Level, count?: number): Level {
  const index = (previous?.index ?? 0) + 1;
  const rng = random(seed + Math.imul(index - 1, 0x9e3779b9));
  const choose = <T>(a: ReadonlyArray<T>) => a[Math.floor(rng() * a.length)];
  const range = (a: number, b: number) => a + rng() * (b - a);

  function shuffle<T>(values: Array<T>) {
    const pool = values.slice();

    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    return pool;
  }

  const n = Math.floor(range(levelLimits.minTargets, levelLimits.maxTargets + 1));
  const requested = count ?? n + Math.floor(range(levelLimits.minDistractions, levelLimits.maxDistractions + 1));
  const total = Math.min(requested, c.objects.length);
  const pool = shuffle(c.objects);
  const targets = pool.filter((k) => previous?.targets.includes(k) !== true).slice(0, n);
  const keys = targets.concat(pool.filter((k) => !targets.includes(k)).slice(0, total - n));

  const items = keys.map((key, i): Item => {
    const target = i < n;

    return {
      key,
      target,
      x: rng(),
      y: rng() ** 0.4,
      scale: target ? range(0.7, 1.5) : rng() < 0.2 ? range(1.5, 2.3) : range(0.5, 1.5),
      rotation: Math.floor(range(-60, 61)),
      saturation: range(0.55, 0.9),
      brightness: range(0.74, 0.98),
    };
  });

  // Shuffle each deck of rooms identically, with no repeats at the seam.
  const rooms = c.backgrounds.slice();
  const deck = random(seed ^ 0xb527);

  for (let i = rooms.length - 1; i > 0; i -= 1) {
    const j = Math.floor(deck() * (i + 1));
    [rooms[i], rooms[j]] = [rooms[j], rooms[i]];
  }

  const choices = shuffle(Object.keys(effects) as Array<Effect>);
  const roll = rng();

  return {
    index,
    seed,
    items: items.slice(n).concat(items.slice(0, n)),
    targets,
    background: rooms[(index - 1) % rooms.length],
    ghost: choose(c.ghosts),
    human: choose(c.humans),
    request: choose(requests),
    thanks: choose(thanks),
    auto: reduced ? [] : choices.slice(0, roll < 0.5 ? 0 : roll < 0.85 ? 1 : 2),
  };
}

export function arrange(items: Array<Item>, field: Bounds, space: Bounds, density: number): View {
  const dpr = Math.min(density > 0 ? density : 1, 2, Math.sqrt(4_000_000 / (field.width * field.height)));
  const width = Math.round(field.width * dpr), height = Math.round(field.height * dpr);
  // A narrow viewport pans over a square. Wider screens use the full space between the bars.
  const visible = space.width * dpr;
  const roomHeight = space.height * dpr;
  const roomWidth = Math.max(visible, roomHeight);
  const left = (space.left - field.left) * dpr;
  const top = (space.top - field.top) * dpr;
  const room = { width: roomWidth, height: roomHeight, left, top, visible, limit: roomWidth - visible };
  const scale = roomHeight / layoutHeight;
  const unit = Math.min(Math.sqrt(roomWidth * roomHeight / 600000), roomHeight / 320);
  const positions = settle(items, roomWidth / scale, unit / scale, swayMargin(room) / scale);

  const placements = positions.map(({ x, y, size }) => ({
    x: left + x * scale,
    y: top + y * scale,
    size: size * scale,
    radius: Math.max(Math.min(21 * dpr, 30 * scale), size * scale * 0.58),
  }));

  return { width, height, dpr, unit, room, placements };
}
