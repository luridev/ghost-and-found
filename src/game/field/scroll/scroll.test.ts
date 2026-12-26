import assert from 'node:assert/strict';
import test from 'node:test';
import { clampScroll, reveal, scrollForCenter, visibleCenter } from '@/game/field/scroll/scroll';
import { arrange } from '@/game/generateLevel/generateLevel';

void test('a 360 × 600 viewport opens at 120 and clamps at 0 and 240 CSS pixels', () => {
  const field = { top: 0, left: 0, width: 360, height: 756 };
  const space = { ...field, top: 60, height: 600 };

  for (const density of [1, 1.5, 2, 3]) {
    const { room, dpr } = arrange([], field, space, density);

    assert.equal(room.width / dpr, 600);
    assert.equal(room.height / dpr, 600);
    assert.equal(room.limit / dpr, 240);
    assert.equal(scrollForCenter(room, 0.5) / dpr, 120);
    assert.equal(clampScroll(room, -100), 0);
    assert.equal(clampScroll(room, 1000) / dpr, 240);
    assert.equal(visibleCenter(room, 60 * dpr), 0.4);
    assert.equal(scrollForCenter(room, 0.4), 60 * dpr);
    assert.equal(reveal(room, room.limit, 25 * dpr, 25 * dpr), 0);
    assert.equal(reveal(room, 0, 575 * dpr, 25 * dpr), room.limit);
    assert.equal(reveal(room, 10, 180 * dpr, 25 * dpr), 10);
  }
});
