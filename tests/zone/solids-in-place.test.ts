// What a district sets in lies where the district is, for the walking floors too. (Ten reckon in metres of their own, and the floors were felt without that: Mrs Yiu's platform lay at 0, 0, 0, and
// from the real one the arrow led down the shaft.)
import { expect, it } from 'vitest';
import { placed } from '../../src/zone/city/bake';
import { EVERY } from '../../src/zone/city/district';
import type { Shapes } from '../../src/zone/city/shapes';

const SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { eager: true, import: 'shapes' });
/** m round its box; some have a stair or a gate a little way outside */ const ROUND = 15;
/** the gorge and the bridge that its card gives to its neighbours */ const WIDER = ['black-streets', 'tower-bridge'];
it.each(EVERY.filter((c) => c.open && SHAPES[`../../src/districts/${c.id}/shapes.ts`]))('$id', ({ id, box: { min, max } }) => {
  const all = placed(SHAPES[`../../src/districts/${id}/shapes.ts`]!({ phone: false })), out = all.filter((b) => (['x', 'y', 'z'] as const).some((k) => b[k] < min[k] - ROUND || b[k] > max[k] + ROUND)); if (!WIDER.includes(id)) expect(out.length).toBeLessThanOrEqual(all.length * .25);
}, 30_000);
