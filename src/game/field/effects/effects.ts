import { random } from '@/game/random/random';
import type { Room } from '@/game/types';

// Limit vertical travel at the outer edges of very wide, shallow windows.
function swayScale(room: Room) {
  return Math.min(1, 4 * room.height / room.width);
}

export function surface(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: false });

  if (context === null) {
    throw new Error('Canvas 2D недоступен');
  }

  return context;
}

// Extend the room behind the HUD using a small soft copy.
export function backdrop(image: HTMLImageElement) {
  const ctx = surface(256, 256);
  ctx.filter = 'blur(2px)';
  ctx.drawImage(image, -8, -8, 272, 272);
  ctx.filter = 'none';
  ctx.fillStyle = '#16082054';
  ctx.fillRect(0, 0, 256, 256);

  return ctx.canvas;
}

export function swayMargin(room: Room) {
  return 0.02 * room.width * swayScale(room);
}

export function sway(ms: number, room: Room) {
  const angle = Math.sin(ms * 0.00077) * 0.024 + Math.sin(ms * 0.00152) * 0.004;

  return angle * swayScale(room);
}

// One event in each nine-second window. A secondary, dimmer glow, never a burst.
export function storm(ms: number, seed: number) {
  const slot = Math.floor(ms / 9000);
  const rng = random(seed + Math.imul(slot, 7919));
  const t = ms % 9000 - (1250 + 3750 * rng());
  const peak = 0.58 + 0.42 * rng();
  const pulse = (x: number) => x < 0 ? 0 : (1 - Math.exp(-x / 32)) * Math.exp(-x / 340);

  return peak * (pulse(t) + (rng() < 0.36 ? 0.59 * pulse(t - 480) : 0));
}

export function beamTexture() {
  const ctx = surface(768, 768);
  const g = ctx.createRadialGradient(384, 384, 0, 384, 384, 384);
  g.addColorStop(0, '#ffdc7f10');
  g.addColorStop(0.065, '#ffdc7f04');
  g.addColorStop(0.135, '#0b0c1a8c');
  g.addColorStop(0.205, '#080919e6');
  g.addColorStop(1, '#060716ee');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 768);

  return ctx.canvas;
}

export function leafTexture() {
  const ctx = surface(192, 64);

  for (const [light, dark] of [['#ffe089', '#ce6521'], ['#ffa95b', '#a52923'], ['#f5da75', '#aa8414']]) {
    const g = ctx.createLinearGradient(36, 8, 24, 58);
    g.addColorStop(0, light);
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.fill(new Path2D('M11 45 Q8 9 60 8 Q57 49 11 45'));
    ctx.fillStyle = '#6e250839';
    ctx.fill(new Path2D('M11 45 Q38 31 60 8 Q57 49 11 45'));
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D('M3 57 Q11 43 23 37 T54 14 M23 37 L25 23 M32 31 L45 31 M39 26 L42 17'));
    ctx.translate(64, 0);
  }

  return ctx.canvas;
}

// Band-limited value noise. Each octave is interpolated smoothly and the density
// falls to zero before the edges of the texture, even when layers intersect.
export function fogTexture() {
  const ctx = surface(512, 256);
  const image = ctx.createImageData(512, 256);
  const rng = random(83);
  const values = Float32Array.from({ length: 256 * 128 }, rng);
  const smooth = (x: number) => x * x * (3 - 2 * x);

  function noise(x: number, y: number) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const s = smooth(x - ix), t = smooth(y - iy);
    const k = ix + iy * 256;
    const a = values[k] * (1 - s) + values[k + 1] * s;
    const b = values[k + 256] * (1 - s) + values[k + 257] * s;

    return a * (1 - t) + b * t;
  }

  for (let y = 0; y < 256; y += 1) {
    for (let x = 0; x < 512; x += 1) {
      const edge = Math.max(0, 1 - ((x - 256) / 255) ** 2 - ((y - 128) / 127) ** 2);

      if (edge === 0) {
        continue;
      }

      let v = 0;

      for (let step = 80, weight = 0.53; step >= 5; step /= 2, weight *= 0.57) {
        v += noise(x / step, y / step) * weight;
      }

      const offset = (y * 512 + x) * 4;
      image.data[offset] = 211;
      image.data[offset + 1] = 222;
      image.data[offset + 2] = 242;
      image.data[offset + 3] = 255 * smooth(edge) * Math.max(0, (v - 0.29) * 1.7);
    }
  }

  ctx.putImageData(image, 0, 0);

  return ctx.canvas;
}

export function mist(ms: number, width: number, height: number, seed: number) {
  const rng = random(seed ^ 3817);
  const time = ms / 1000;

  return Array.from({ length: 10 }, (_, i) => {
    const a = i * 2.4 + time * (0.09 + 0.08 * rng());
    const t = (time / (28 + rng() * 22) + i * 0.314 + 0.08) % 1;
    const f = i % 2 !== 0 ? t : 1 - t;

    return {
      x: width * (f * 1.65 - 0.325),
      y: height * (0.15 + 0.72 * rng() + 0.09 * Math.cos(a)),
      width: width * (0.63 + 0.44 * rng() + 0.15 * Math.cos(a)),
      height: height * (0.44 + 0.35 * rng() + 0.12 * Math.sin(a)),
      angle: 0.24 * Math.sin(a * 0.8),
      alpha: 0.56 * Math.min(1, t * 7, (1 - t) * 7) * (0.8 + 0.2 * Math.sin(a)),
    };
  });
}
