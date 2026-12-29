// PLAY, sixty landings on lower floors. A cut hook also needs to work on
// its second throw, even when it drops him back onto the very same street.
import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { crossbars } from '../../src/districts/kite-roofs/stair';
import { HALF, NET, STREET, houseOf, middle } from '../../src/districts/kite-roofs/where';
import { on, round } from '../../src/districts/the-well/where';
import { from, RUN } from '../../src/districts/tower-stair/plan';
import { film, loadCity } from '../../tools/v3/edges-city';
import { trip, type Drop } from '../../tools/v3/edges-drops';
import { at, show, type Point } from '../../tools/v3/edges-walk';

const west = [-1, 0] as const, south = [0, 1] as const;
const roof: Drop[] = [];
for (const [id, z, actions] of [
  ['w1', -155.5, ['shove', 'release', 'sprint']],
  ['w2', -145.5, ['run', 'shove', 'release']],
  ['w3', -134.9, ['dodge', 'jump', 'sprint']],
  ['w4', -125.1, ['release', 'dodge', 'sprint']],
  ['w5', -118, ['jump', 'sprint', 'shove']],
  ['w6', -102.8, ['dodge', 'run', 'jump']],
] as const) {
  const h = houseOf(id);
  // The clock stands just north of the first iron. Start on the open roof.
  actions.forEach((start, i) => {
    const from: Point = [h.x - h.hx + 1.17, h.top, z + (id === 'w1' ? i / 2 : i - 1)];
    // A sprint off the third house can land on the new crosspiece. He
    // must be able to throw back to the roof from there too.
    const y = id === 'w3' && start === 'sprint' ? crossbars[0]!.y1 : STREET;
    roof.push({ from, direction: west, start, y, out: 'kite-roofs/' + id });
  });
}
const nets: Drop[] = [];
for (const [z, start] of [[-156, 'run'], [-151, 'jump'], [-147, 'jump'], [-142, 'jump'], [-139, 'jump'], [-122, 'jump'], [-118, 'dodge'], [-115, 'sprint']] as const) {
  nets.push({ from: [middle(z) - HALF + 1.45, STREET, z], direction: west, start, y: NET, out: z < -128 ? 'kite-roofs/lip147' : 'kite-roofs/lip124' });
}
const air: Drop[] = [-158, -157, -156, -118, -117, -115].map(z => {
  const long = z === -158 || z > -118;
  return { from: [middle(z) - HALF + 1.12, STREET, z], direction: west, start: 'wind', y: NET,
    wind: { gust: z < -128 ? 'lip' : 'bend', hold: long ? 80 : 49, steer: long ? 34 : 26 },
    out: z < -128 ? 'kite-roofs/lip147' : 'kite-roofs/lip124' };
});
const casts: Drop[] = ([
  [171, -155.5, 'w1'], [170.1, -145.5, 'w2'], [172.5, -134.9, 'w3'], [173.7, -118, 'w5'], [178.3, -102.8, 'w6'],
] as const).map(([x, z, id]) => ({ from: [x, STREET, z], direction: [1, 0], start: 'hook', y: STREET, out: 'kite-roofs/' + id }));

/** Step off the outside of a hanging flight, cross the lower ring to the
 * foot of the same stair and climb it to the next street. */
function ring(deg: number, r: number, y: number): Point {
  const [x, , z] = on(deg, r);
  return [2 + x, y, 4 + z];
}
function shaft(a: number, y: number, start: 'jump' | 'two', landing?: number): Drop {
  const upper = y > 196, top = upper ? 211 : 196, low = upper ? 196 : 178;
  const head = upper ? -90 : 0, foot = upper ? -33.75 : 56.25;
  const out: Point[] = [ring(a, 36.65, low), ring(a, 35, low)];
  const n = Math.ceil(Math.abs(a - foot) / 6);
  for (let i = 1; i <= n; i++) out.push(ring(a + (foot - a) * i / n, 35, low));
  for (let i = 0; i <= 15; i++) out.push(ring(foot + (head - foot) * i / 15, 31.5, low + (top - low) * i / 15));
  return { from: ring(a, 31.5, y), direction: round(a, 1), start, y: landing ?? low, out };
}
const well = [shaft(-72, 206, 'jump', 198.72), shaft(-45, 199, 'two'),
  ...([[18, 190], [30, 186], [40, 183]] as const).flatMap(([a, y]) => [shaft(a, y, 'jump'), shaft(a, y, 'two')])];

const mill: Drop[] = [], gold: Drop[] = [], kitchen: Drop[] = [], tower: Drop[] = [];
for (const start of ['jump', 'two'] as const) for (const z of [-185.6, -186.65]) {
  mill.push({ from: [start === 'jump' ? 148.3 : 148.6, 449.19, z], direction: west, start, y: 440.7,
    out: [[145, 440.7, -172.2], [145.8, 440.7, -171.7], [148.4, 440.7, -171.9], [148.45, 449.19, -186.09]] });
}
for (const start of ['run', 'sprint', 'shove', 'jump', 'two', 'dodge'] as const) {
  kitchen.push({ from: [-151.1, 261.14, -7.7], direction: south, start, y: 250.12, out: 'city/-149.74_262.49_-7.89' });
}
for (const x of [-135.92, -135.75]) {
  gold.push({ from: [x, 321.91, -140.95], direction: south, start: 'jump', y: 319.4, out: [[-135.78, 318.75, -135.1], [-135.78, 321.91, -140.75]] });
}
const lip = from(3) + RUN;
for (const x of [64, 65.8, 67.3, 68.2]) for (const start of ['jump', 'two'] as const) {
  tower.push({ from: [x, 250, lip + .64], direction: [0, -1], start, y: start === 'two' ? 245.38 : 247.34, out: [[x, 250, lip + 1.4], [70, 250.05, 133.49]] });
}

const groups = { well, mill, kitchen, gold, tower, roof, nets, air };
test('sixty lower-floor returns plus the cut lines', () => {
  expect(Object.values(groups).flat()).toHaveLength(60);
  expect(casts).toHaveLength(5);
});

describe.skipIf(!process.env.CITY && !existsSync(film))('PLAY · re-entry', () => {
  let city: Awaited<ReturnType<typeof loadCity>>;
  beforeAll(async () => { city = await loadCity(); }, 120000);
  for (const [name, routes] of Object.entries({ ...groups, casts })) test(name, async () => {
    const scene = name === 'well' ? await city(at([2, 211, 4]), 56)
      : ['air', 'nets', 'casts', 'roof'].includes(name) ? await city(at([179, 407, -127]), 37)
      : await city(at(routes[0]!.from));
    try {
      for (const [i, r] of routes.entries()) {
        const id = name + '/' + (i + 1);
        const result = trip(scene, r);
        const { down, net, first, time, end, landed } = result;
        expect(first, id).toBeLessThanOrEqual(5);
        expect(time, id).toBeLessThanOrEqual(60);
        if (name === 'air' || name === 'nets') expect(net, id).toBe(true);
        if (name !== 'casts') expect(r.from[1] - landed.y, id).toBeGreaterThan(1.75);
        if (process.env.EDGES_LEDGER) console.log('RETURN', id, r.start, show(at(r.from)), show(landed), down.toFixed(2), typeof r.out === 'string' ? r.out + (result.hop ? '+jump' : '') : 'stairs', first.toFixed(2), time.toFixed(2), show(end), 'no-map');
      }
    } finally { scene.place.phys.world.free(); }
  }, 120000);
});
