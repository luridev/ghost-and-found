import assert from 'node:assert/strict';
import test from 'node:test';
import { Silk } from '@/game/field/Silk/Silk';

void test('a sparse stroke stays clear in local coordinates across a rotation', () => {
  const silk = new Silk(0);

  silk.layout({
    room: { left: 0, top: 60, width: 450, height: 450, visible: 390, limit: 60 },
    width: 390,
    height: 844,
    dpr: 1,
    unit: 1,
    placements: [{ x: 100, y: 300, size: 46, radius: 28 }],
  });

  assert.equal(silk.blocked(100, 300), true);

  silk.erase(2, 300, 198, 300);
  assert.equal(silk.blocked(100, 300), false);
  assert.equal(silk.blocked(100, 350), true);

  silk.layout({
    room: { left: 0, top: 65, width: 1688, height: 650, visible: 1688, limit: 0 },
    width: 1688,
    height: 780,
    dpr: 2,
    unit: 2,
    placements: [{ x: 960, y: 320, size: 92, radius: 56 }],
  });

  assert.equal(silk.blocked(960, 320), false);
  assert.equal(silk.blocked(960, 420), true);

  silk.erase(960, 420, 960, 420);
  assert.equal(silk.blocked(960, 420), false);
  assert.equal(silk.blocked(960, 220), true);
});
