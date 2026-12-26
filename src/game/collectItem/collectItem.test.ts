import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectItem } from '@/game/collectItem/collectItem';
import type { Search } from '@/game/types';

await test('only the final distinct target awards a rescue, even before animation ends', () => {
  const level = { targets: ['a', 'b', 'c'], human: 'visitor' };
  const initial: Search = { found: [], progress: { saved: 8, unlocked: new Set() } };
  const one = collectItem(initial, level, 'a');
  const repeated = collectItem(one, level, 'a');
  const miss = collectItem(repeated, level, 'other');
  const two = collectItem(miss, level, 'b');

  assert.deepStrictEqual(two.found, ['a', 'b']);
  assert.deepStrictEqual(two.progress, initial.progress);

  const rescued = collectItem(two, level, 'c');
  const duplicate = collectItem(rescued, level, 'c');

  assert.deepStrictEqual(duplicate.progress, { saved: 9, unlocked: new Set(['visitor']) });

  const next = collectItem({ ...duplicate, found: ['a', 'c'] }, level, 'b');

  assert.deepStrictEqual(next.progress, { saved: 10, unlocked: new Set(['visitor']) });
});
