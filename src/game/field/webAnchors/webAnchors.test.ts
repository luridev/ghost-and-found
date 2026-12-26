import assert from 'node:assert/strict';
import test from 'node:test';
import { webAnchors } from '@/game/field/webAnchors/webAnchors';

const items = Array.from({ length: 42 }, (_, i) => ({
  key: String(i), target: i >= 38, x: 0, y: 0, rotation: 0, brightness: 1, saturation: 1, scale: 1,
}));

void test('web patches use distinct props without bias from target flags', () => {
  const anchors = new Set<number>();
  const counts = new Set<number>();
  const inverted = items.map((item) => ({ ...item, target: !item.target }));

  for (let seed = 0; seed < 1000; seed += 1) {
    const sample = webAnchors({ seed, index: 1, items });
    const reversed = webAnchors({ seed, index: 1, items: inverted });
    assert.deepStrictEqual(sample, reversed);
    assert.equal(sample.length, new Set(sample).size);
    counts.add(sample.length);

    for (const i of sample) {
      anchors.add(i);
    }
  }

  assert.deepStrictEqual(counts, new Set([1, 2, 3]));
  assert.deepStrictEqual(anchors, new Set(items.keys()));
});
