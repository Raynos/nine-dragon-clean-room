// The dam, as a list out of which ../quarter.ts makes it. It has no railing: two low walls of cast stone, one over the city and one over the sea; and in its middle the valve house, which is the
// city's own, gets a front.
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { painted, plain } from '../../look/things/make';
import type { Quarter } from '../quarter';
import { DAM, edgeOf, named, planOf, put, seeded, walled, wallSolids, Y, type Run } from '../north-road/road';
import { GATE as MEADOW } from '../dam-meadow/where';
import { lakeSolids, lakeStairs } from './steps';
import { CITY, GAPS, HOUSE, M, SEA, SOUP, STALLS, WAY } from './where';

const p = (along: number, across: number, turn = 0) => put(M, along, across, turn), thing = named(M), good = seeded(M);
const corner = (along: number, across: number): readonly [number, number] => { const [x, z] = p(along, across); return [x, z]; };
/** over the city, over the sea, and across both ends, where the roads on the cliffs come in from the south */
export const WALL: readonly Run[] = [...edgeOf(M, DAM, ...CITY), /* (open where the stairs go down to the lake) */ ...edgeOf(M, -DAM, 0, GAPS[0][0]), ...edgeOf(M, -DAM, GAPS[0][1], SEA[0]), ...edgeOf(M, -DAM, SEA[1], GAPS[1][0]), ...edgeOf(M, -DAM, GAPS[1][1], M.LONG), /* (open in its middle: the way into the meadow, ../dam-meadow) */ [-104.6, -204.6, ...MEADOW.from], [...MEADOW.to, ...corner(0, -DAM)], [...corner(M.LONG, -DAM), 91.7, -204.6]];
const TILE: Paint = { scan: 'tile-worn', tint: [.8, .9, .84], wet: .6, grime: .8 }, PLASTER: Paint = { scan: 'plaster-pink', tint: [.98, .9, .72], wet: .5, grime: .9 }, IRON = painted([.05, .13, .1], { wet: .7, grime: .8 }), WHEEL = painted([.42, .05, .03], { wet: .6 }), LIT = plain([1, .66, .32], { glow: .11 }), SILL: Paint = { scan: 'paving-granite', tint: [.84, .82, .76], wet: .7, grime: .7 };
type Walls = Block['walls'];
/** tiles below, plaster above, a sill between and a cornice */
const clad = (s: Walls, wide: number): void => { const top = HOUSE.high; s.box([-.04, -.1, -.1], [wide + .04, 1.3, .06], TILE, { skip: 'yz' }); s.box([-.04, 1.3, -.1], [wide + .04, top - .3, .04], PLASTER, { skip: 'yYz' }); s.box([-.08, 1.3, -.1], [wide + .08, 1.38, .1], SILL, { bevel: .015 }); s.box([-.2, top - .3, -.1], [wide + .2, top + .02, .34], SILL, { bevel: .03 }); };
/** a lit window behind bars */
const barred = (s: Walls, x: number): void => {
  s.box([x - .72, 1.6, .03], [x + .72, 3.1, .08], IRON, { bevel: .01 }); s.quad([x - .64, 1.68, .085], [x + .64, 1.68, .085], [x + .64, 3.02, .085], [x - .64, 3.02, .085], LIT); for (let i = 1; i < 7; i++) s.box([x - .64 + i * .183 - .012, 1.68, .09], [x - .64 + i * .183 + .012, 3.02, .115], IRON, { skip: 'yY' });
  s.box([x - .72, 2.32, .09], [x + .72, 2.37, .12], IRON); s.box([x - .84, 1.48, 0], [x + .84, 1.6, .2], SILL, { bevel: .015 });
};
/** the valve house: its two sides, which one sees from afar along the dam, and its front with a door, three windows, a wheel as high as a man on its pipe, and a lamp on each side */
function house(b: Block): void {
  const s = b.walls, wide = HOUSE.x[1] - HOUSE.x[0], deep = HOUSE.z[1] - HOUSE.z[0];
  s.at([HOUSE.x[0], Y, HOUSE.z[0]], -90, () => { clad(s, deep); barred(s, 4.3); }); s.at([HOUSE.x[1], Y, HOUSE.z[1]], 90, () => { clad(s, deep); barred(s, 2.2); });
  b.at([HOUSE.x[0], Y, HOUSE.z[1]], 0, () => {
    clad(s, wide); for (const x of [1.7, 8.5, 11.3]) barred(s, x);
    b.draw('door', [4, .02, .05], 0, { seed: 31 }); b.draw('cooler', [6.4, 3.5, .04], 0, { seed: 4 }); b.draw('pipes', [12.6, .1, .06], 0, { seed: 9, high: 4.4 });
    // the wheel and its pipe
    s.tube([[6.1, -.1, .34], [6.1, 1.25, .34]], .16, IRON, 12); s.tube([[6.1, 1.25, .1], [6.1, 1.25, .62]], .11, IRON, 10, true); const ring = Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [6.1 + Math.cos(a) * .62, 1.25 + Math.sin(a) * .62, .62] as const; });
    s.tube(ring, .035, WHEEL, 7); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; s.tube([[6.1 - Math.cos(a) * .6, 1.25 - Math.sin(a) * .6, .62], [6.1 + Math.cos(a) * .6, 1.25 + Math.sin(a) * .6, .62]], .022, WHEEL, 5); }
    for (const x of [2.85, 9.9]) { s.tube([[x, 3.35, .04], [x, 3.6, .4], [x, 3.5, .75]], .02, IRON, 5); s.lamp({ at: [x, 3.25, .8], colour: [1, .74, .44], power: 34, reach: 10, kind: 'lamp' }); s.box([x - .1, 3.28, .7], [x + .1, 3.5, .9], LIT, { bevel: .03 }); }
  });
}
const line = (along: number): Quarter['lines'][number] => { const [a, b] = p(along, -4.4), [c, d] = p(along, 4.4); return [a, b, c, d, 4.3]; };
export const QUARTER: Quarter = {
  plan: planOf('north-dam', 3163, WAY, 2.8), y: Y, ground: [], ends: [], rails: [], lines: [line(STALLS[0] - 3), line(SOUP + 4)],
  lamps: [...[12, 32, 66, STALLS[0] - 3, SOUP + 4, 176, 192, 207].map((a) => p(a, -4.4, 180)), ...[22, 44, 76, STALLS[0] - 3, 104, 122, SOUP + 4, 156, 184, 200].map((a) => p(a, 4.4))],
  goods: [
    good('stall', STALLS[0], -4.85, 180, 14), good('stall', STALLS[1], 4.85, 0, 26), good('cart', 28, 3.9, 86, 9), good('gas', SOUP + 1.7, -4.55, 0, 4), good('crates', SOUP - 2.3, -4.4, 180, 12), good('carton', STALLS[0] + 2, -4.4, 15, 4), good('basket', STALLS[0] - 2, -4.4, 0, 7), good('crates', STALLS[1] + 2.2, 4.4, 0, 3), good('cart', 190, -3.9, 92, 16),
    good('pot', SEA[0] - .8, -4.4, 0, 14), good('pot', 78, 4.4, 0, 18), good('pot', 124, 4.4, 0, 23), good('pot', 146, -4.4, 0, 31), good('pot', 198.4, 4.4, 0, 37), good('basket', 166, 4.4, 0, 11),
  ],
  benches: [p(98, 4.2, 180), p(119.8, 4.2, 180), p(127, 4.2, 180), p(150, -4.2, 0), p(180, 4.2, 180)], things: [thing('tea-counter', SOUP, -3.9, 180), thing('rice-jar', SOUP - 3.2, -4.4, 0), thing('hamper', 72, -4.3, 200), thing('rope-coils', 160, -4.3, 20), thing('loading-basket', 189, 4.1, 10), thing('hanging-balance', STALLS[1] - 2.1, 4.4, 0)],
  more: (b) => { walled(b.walls, WALL); house(b); lakeStairs(b); }, also: () => [...wallSolids(WALL), ...lakeSolids(), { tone: 'wall', x: (HOUSE.x[0] + HOUSE.x[1]) / 2, y: Y + 2.5, z: (HOUSE.z[0] + HOUSE.z[1]) / 2, hx: (HOUSE.x[1] - HOUSE.x[0]) / 2, hy: 2.5, hz: (HOUSE.z[1] - HOUSE.z[0]) / 2 }, { tone: 'wall', x: HOUSE.x[0] + 6.1, y: Y + 1, z: HOUSE.z[1] + .3, hx: .6, hy: 1, hz: .35 }],
};
