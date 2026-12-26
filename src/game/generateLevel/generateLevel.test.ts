import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reveal } from '@/game/field/scroll/scroll';
import { arrange, generateLevel } from '@/game/generateLevel/generateLevel';
import type { Catalogue, Level } from '@/game/types';

const catalogue: Catalogue = {
  objects: Array.from({ length: 80 }, (_, i) => `item-${i}`),
  backgrounds: ['study', 'hall', 'attic', 'library'],
  ghosts: ['ghost'],
  humans: ['human'],
  music: ['track'],
};

void test('a seeded series cycles through rooms without duplicate items or consecutive targets', () => {
  const rooms = new Set<string>();
  let previous: Level | undefined;

  for (let i = 0; i < 32; i += 1) {
    const level = generateLevel(catalogue, 584, false, previous);
    const replay = generateLevel(catalogue, 584, false, previous);
    const { targets, items } = level;

    assert.deepStrictEqual(level, replay);
    assert.ok(targets.length >= 3 && targets.length <= 5);
    assert.equal(new Set(items.map((item) => item.key)).size, items.length);
    assert.deepStrictEqual(items.filter((item) => item.target).map((item) => item.key), targets);
    assert.ok(items.slice(-targets.length).every((item) => item.target));
    assert.ok(targets.every((key) => previous?.targets.includes(key) !== true));
    assert.notEqual(level.background, previous?.background);

    rooms.add(level.background);

    if (level.index % catalogue.backgrounds.length === 0) {
      assert.deepStrictEqual(rooms, new Set(catalogue.backgrounds));
      rooms.clear();
    }

    previous = level;
  }
});

void test('automatic effects include ordinary rooms and combinations, and respect reduced motion', () => {
  const variants = new Set<number>();

  for (let seed = 0; seed < 64; seed += 1) {
    const level = generateLevel(catalogue, seed, false);
    const reduced = generateLevel(catalogue, seed, true);

    variants.add(level.auto.length);
    assert.equal(reduced.auto.length, 0);
    assert.deepStrictEqual(reduced.items, level.items);
  }

  assert.ok(variants.has(0));
  assert.ok(variants.has(1));
  assert.ok(variants.has(2));
});

void test('all items can be brought into view between the HUD bars in both orientations at maximum sway', () => {
  const level = generateLevel(catalogue, 584, false, undefined, 42);
  assert.equal(level.items.length, 42);

  for (const [width, height, top, bottom, density] of [
    [320, 568, 60, 96, 3], [568, 320, 50, 66, 2], [1366, 768, 68, 112, 1], [2560, 1080, 68, 112, 2],
  ]) {
    const field = { top: 0, left: 0, width, height };
    const space = { ...field, top, height: height - top - bottom };
    const view = arrange(level.items, field, space, density);

    for (const [index, target] of view.placements.entries()) {
      if (level.items[index].target) {
        for (const other of view.placements.slice(index + 1)) {
          const distance = Math.hypot(target.x - other.x, target.y - other.y);
          assert.ok(distance > target.radius && distance > other.radius);
        }
      }

      const scroll = reveal(view.room, 0, target.x, target.size * 0.75);
      const dx = target.x - scroll - view.width / 2;
      const dy = target.y - view.height / 2;

      for (const angle of [-0.028, 0.028]) {
        const x = view.width / 2 + dx * Math.cos(angle) - dy * Math.sin(angle);
        const y = view.height / 2 + dx * Math.sin(angle) + dy * Math.cos(angle);
        const rotation = level.items[index].rotation * Math.PI / 180 + angle;
        const extent = target.size * (Math.abs(Math.cos(rotation)) + Math.abs(Math.sin(rotation))) / 2;
        assert.ok(x - extent >= 0 && x + extent <= view.width);
        assert.ok(y - extent >= top * view.dpr && y + extent <= (height - bottom) * view.dpr);
      }
    }
  }
});

void test('the same square layout survives changes to the narrow viewport, insets and DPR', () => {
  const { items } = generateLevel(catalogue, 31, false);
  const portrait = { width: 360, height: 800, top: 0, left: 0 };
  const narrow = { width: 400, height: 740, top: 0, left: 0 };
  const a = arrange(items, portrait, { ...portrait, top: 80, height: 600 }, 1);
  const b = arrange(items, narrow, { width: 330, height: 540, top: 70, left: 50 }, 3);
  assert.equal(b.room.left, 50 * b.dpr);
  assert.equal(b.room.top, 70 * b.dpr);
  assert.equal(b.room.limit, (540 - 330) * b.dpr);
  const k = b.room.height / a.room.height;

  for (const [i, p] of a.placements.entries()) {
    const q = b.placements[i];
    assert.ok(Math.abs((p.x - a.room.left) * k - (q.x - b.room.left)) < 1e-8);
    assert.ok(Math.abs((p.y - a.room.top) * k - (q.y - b.room.top)) < 1e-8);
    assert.ok(Math.abs(p.size * k - q.size) < 1e-8);
  }
});

void test('wide rooms use the entire safe width without scrolling or clipping items at the sides', () => {
  const { items } = generateLevel(catalogue, 31, false);
  const field = { width: 1440, height: 900, top: 0, left: 0 };
  const space = { width: 1370, height: 720, top: 68, left: 50 };
  const { room, placements, dpr } = arrange(items, field, space, 2);
  assert.equal(room.limit, 0);
  assert.equal(room.left, space.left * dpr);
  assert.equal(room.width, space.width * dpr);
  assert.equal(room.height, space.height * dpr);
  assert.ok(placements.some((p) => p.x < room.left + 0.2 * room.width));
  assert.ok(placements.some((p) => p.x > room.left + 0.8 * room.width));
});
