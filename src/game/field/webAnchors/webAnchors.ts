import { random } from '@/game/random/random';
import type { Level } from '@/game/types';

// Draw uniformly without replacement from all props. An independent stream
// keeps both the deck and the generator of the next level intact.
export function webAnchors(level: Pick<Level, 'seed' | 'index' | 'items'>) {
  const rng = random(level.seed ^ Math.imul(level.index, 0x93d765dd));

  for (let i = 0; i < 4; i += 1) {
    rng();
  }

  const pool = level.items.map((_, i) => i);
  const count = Math.min(pool.length, 1 + Math.floor(rng() * 3));

  return Array.from({ length: count }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]);
}
