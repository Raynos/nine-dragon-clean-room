// What a district sets in lies where the district is, for the walking floors too. (Ten reckon in metres of their own, and the floors were felt without that: Mrs Yiu's platform lay at 0, 0, 0, and
// from the real one the arrow led down the shaft.)
import { expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { placed, SPANS } from '../../src/zone/city/bake';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { EVERY, withRooms } from '../../src/zone/city/district';
import type { Shapes } from '../../src/zone/city/shapes';

const SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { eager: true, import: 'shapes' });
/** m round its box; some have a stair or a gate a little way outside */ const ROUND = 15;
/** the gorge and the bridge that its card gives to its neighbours */ const WIDER = ['black-streets', 'tower-bridge'];
it.each(EVERY.filter((c) => c.open && SHAPES[`../../src/districts/${c.id}/shapes.ts`]))('$id', ({ id, box: { min, max } }) => {
  const made = SHAPES[`../../src/districts/${id}/shapes.ts`]!({ phone: false }), all = placed(made), out = all.filter((b) => (['x', 'y', 'z'] as const).some((k) => b[k] < min[k] - ROUND || b[k] > max[k] + ROUND)); if (!WIDER.includes(id)) expect(out.length).toBeLessThanOrEqual(all.length * .25);
  // A column sees all neighbouring cells. Even turned on its diagonal, every collider within 3 m of the column must belong to a card in those cells, or one loaded everywhere.
  const bodies = placed(withRooms(made, ROOMS.filter((r) => r.group === id)));
  const across = bodies.some((b) => {
    const reach = Math.hypot(Math.max(.02, b.hx), Math.max(.02, b.hy), Math.max(.02, b.hz)) + 3;
    return (['x', 'y', 'z'] as const).some((k) => Math.max(min[k] - b[k], b[k] - max[k]) + reach >= M.cellSize);
  });
  if (across) expect(SPANS.has(id)).toBe(true);
}, 30_000);
