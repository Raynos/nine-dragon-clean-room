// Whatever looks like a floor beyond the rail of Sparrow Town's first street is one: the real body, put on the beams there, doesn't sink through them.
import { expect, test } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { shapes } from '../../src/districts/sparrow-town/shapes';
import { LEDGE, SUPPER } from '../../src/districts/sparrow-town/dressing';
import { FLOOR, spot } from '../../src/districts/sparrow-town/where';

test('the beams beyond the rail hold', async () => {
  const place = new Place(await Physics.create(), { solids: shapes({ phone: false }).ground.solids as Solid[], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); place.phys.step(); place.phys.refreshQueries();
  const top = (s: number, q: number): number => { const [x, y, z] = spot(s, q, 1.6), hit = place.phys.cast(x, y, z, 0, -1, 0, 4); return hit ? y - hit.t - FLOOR : -99; };
  // (the three places that were counted as hollow, told in the street's metres, and the whole of each beam)
  for (const [s, q] of [[22.9, 3.4], [19.3, 3.35], [8.5, 3.24]] as const) expect(top(s, q), 's ' + s + ' q ' + q).toBeGreaterThan(-.2);
  for (let s = LEDGE.from + .1; s < LEDGE.to; s += .4) expect(top(s, LEDGE.z), 'ledge at ' + s).toBeCloseTo(LEDGE.y, 1);
  for (let q = 2.7; q < SUPPER.to; q += .3) expect(top(SUPPER.x, q), 'supper beam at ' + q).toBeCloseTo(SUPPER.y, 1);
});
