import { effects } from '@/game/config';
import type { Effect } from '@/game/types';

export function debugOptions() {
  const params = new URLSearchParams(location.search);
  const backend = params.get('renderer');
  const mode = params.get('effect') ?? 'auto';
  const count = Number(params.get('count'));
  const selected = (Object.keys(effects) as Array<Effect>).filter((key) => mode.split(',').includes(key));

  return {
    skip: params.get('skip') === '1',
    renderer: backend === 'canvas' ? 'canvas' : backend === 'webgl' || backend === 'webgl2' ? 'webgl' : 'auto',
    seed: params.has('seed') ? Number(params.get('seed')) >>> 0 : undefined,
    count: Number.isInteger(count) && count >= 5 && count <= 200 ? count : undefined,
    manual: mode !== '' && mode !== 'auto' ? selected : undefined,
  } as const;
}
