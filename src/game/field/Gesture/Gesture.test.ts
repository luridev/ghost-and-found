import assert from 'node:assert/strict';
import test from 'node:test';
import { Gesture } from '@/game/field/Gesture/Gesture';

void test('a tap tolerates finger jitter in CSS pixels through release', () => {
  for (const dpr of [1, 1.5, 2]) {
    const tap = new Gesture(100, 100, dpr, false);
    assert.equal(tap.move(100 + 6 * dpr, 100 + 4 * dpr), 0);
    assert.equal(tap.move(100, 100), 0);
    assert.equal(tap.kind, 'tap');
    assert.equal(tap.move(100, 100 + 8 * dpr), 0);
    assert.equal(tap.kind, 'swipe');
  }
});

void test('a swipe stays a swipe on reversal, at a camera edge and back at the start', () => {
  const drag = new Gesture(20, 50, 2, false);
  assert.equal(drag.move(32, 50), 0);
  assert.equal(drag.move(36, 50), 16);
  assert.equal(drag.move(110, 50), 74);
  assert.equal(drag.move(109, 50), -1);
  assert.equal(drag.move(20, 50), -89);
  assert.equal(drag.kind, 'swipe');
});

void test('only the initial web hit starts a wipe and the entire stroke consumes no pan distance', () => {
  const stroke = new Gesture(50, 20, 1, true);
  assert.equal(stroke.kind, 'wipe');
  assert.equal(stroke.move(350, 50), 0);
  assert.equal(stroke.move(50, 20), 0);
  assert.equal(stroke.kind, 'wipe');
});
