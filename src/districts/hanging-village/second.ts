// The village's second street, over the path's foot: three houses side by side, five floors of them, each with a gallery deep enough to cook on, and a stair
// of its own up from the yards. The first street makes rope; this one feeds it. Measured on the city's own pieces, which stay solid under it.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { edge } from '../../zone/city/edges';
import { GAP } from '../steel-door/where';
import { LOFT_TURN } from './below';
import { GATE } from './deck';
import { doorOf, lantern, luck } from './houses';
import { rockAt } from './rock';
import { poles } from './way';
import type { House } from './where';

/** the three houses of the lowest floor: middle along the cliff, how wide, the middle of the floor. Each floor is 6.25 m higher and stands 375 mm further back */
const COLUMNS = [{ z: -152.71, wide: 5.1, x: -175.77 }, { z: -147.59, wide: 5.1, x: -175.62 }, { z: -142.47, wide: 5.1, x: -175.49 }] as const, FLOOR = 331.25, UP = 6.25, BACK = .3735;
/** where the houses end: a terrace of planks beside each floor, open to the sky or under the next one. The path comes down on the lowest */
export const TERRACES = [[-172.25, 0], [-172.63, 1], [-173, 2], [-173.38, 3], [-174.13, 5]].map(([front, k]) => ({ front: front!, deep: 5.1, from: -139.9, to: -134.8, y: FLOOR + UP * k! }));
/** (between the fourth floor and the last one there is only rock) */
export const SECOND: readonly House[] = [0, 1, 2, 3, 5].flatMap((k) => COLUMNS.map(({ z, wide, x }, i): House => ({ id: `b${i}h${k}`, x: x - BACK * k, z, wide, turn: 90, row: k, foot: 1.55, y: FLOOR + UP * k, edge: 3.15 })));
/** how high things hang under its eaves */
export const EAVE = 2.42;
/** a place before a house, in the city's metres: `along` its front from the middle, counted away from its door, and `out` from the floor's middle (the wall stands at 1.25, the edge is at 3.15) */
export const before = (h: House, along: number, out: number): V3 => { const away = doorOf(h) < 0 ? 1 : -1; return [h.x + out, h.y! + .03, h.z - away * along]; };
/** its stair: from the yards up to the ninth landing, beside the first house */
const RUNS = [-174.06, -175.31, -174.06, -175.63, -174.38, -176.01, -174.76, -176.38, -175.13], LANDS = [[-175.59, 4.3], [-175.69, 4.5], [-175.78, 4.7], [-176.01, 4.5], [-176.21, 4.9], [-176.38, 4.5], [-176.58, 4.9], [-176.81, 4.6], [-177.01, 5]] as const;
export const STAIR = {
  flights: RUNS.map((x, i) => ({ x, y: 324.92 + 3.125 * i })), turns: { south: -156.65, north: -161.48, wide: 1.15, rise: 3.11, steps: 17 }, id: 'second ', /** on from the last one to the topmost gallery (upper.ts) */ open: 8, /** (on to the ledge with the steel door) */ gap: GAP,
  landings: LANDS.map(([x, deep], i) => ({ x, z: i % 2 ? -156.02 : -162.11, y: 328.12 + 3.125 * i, deep })),
};
/** The end of each lower floor's gallery beside the stair's landing: .75 m stood open there, between the gallery's rail and the landing's, and one slipped through. From x to x, the height, and z */
const SLOTS = SECOND.filter((h) => h.id[1] === '0' && h.row < 4).map((h) => { const l = STAIR.landings[h.row * 2 + 1]!; return { from: l.x + l.deep / 2 - .1, to: h.x + 3.03, y: h.y!, z: h.z - h.wide / 2 - .03 }; });
/** solid as they are drawn */
export const slotRails = (): Solid[] => SLOTS.map(({ from, to, y, z }) => ({ x: (from + to) / 2, y: y + .53, z, hx: (to - from) / 2, hy: .53, hz: .045, tone: 'wall' }));
const wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .35, grime: .45 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 };
/** what joins it: a step of planks from the stair's landing to each first gallery, boards over the gap between two houses, and a rail where the street ends over the path */
export function secondRow(s: Shape): void {
  for (const h of SECOND) {
    const y = h.y!, edge = h.x + 3.15, i = Number(h.id[1]), k = h.row;
    if (i === 0 && k < 5) for (let n = 0; n < 5; n++) { const c = luck('sill', k * 9 + n); s.box([edge - 1.75 + n * .34, y + .03, h.z - h.wide / 2 - .55], [edge - 1.42 + n * .34, y + .055, h.z - h.wide / 2 + .5 + c * .12], wood(.8 + c * .4), { bevel: .008 }); }
    if (i) for (let n = 0; n < 5; n++) { const c = luck('gap', i * 50 + k * 9 + n), z = h.z - h.wide / 2; s.box([edge - 1.8 + n * .35, y + .03, z - .5 + c * .1], [edge - 1.46 + n * .35, y + .05, z + .42 + c * .1], wood(.8 + c * .4), { bevel: .008 }); }
      }
  SLOTS.forEach(({ from, to, y, z }, k) => poles(s, [[from, y, z], [to, y, z]], `slot${k}`));
  for (const [k, { front, deep, from, to, y }] of TERRACES.entries()) {
    const n = 21, w = (to - from) / n, back = front - deep; for (let i = 0; i < n; i++) { const c = luck('terrace', k * 60 + i), z = from + i * w; s.box([back, y - .045, z + .006], [front + (c - .4) * .1, y + .028 + (c - .5) * .01, z + w - .006], wood(.76 + c * .55), { skip: 'x' }); }
    for (const x of [front - .22, front - 2.4]) s.box([x - .09, y - .36, from - .06], [x + .09, y - .05, to + .04], OLD, { bevel: .012 }); for (const z of [from + .6, to - .5]) s.tube([[front - .25, y - .3, z], [rockAt(y - 2.4, z) + .1, y - 2.4, z]], .07, OLD, 6);
    // (on the lowest the path comes down through the gap in its rail)
    const x = front - .1, end = to - .08; const corner: V3[] = [[x, y, end], [k ? back + .9 : -174.3, y, end]];
    // (the topmost has a way through its rail, on to the deck)
    const gap = k === TERRACES.length - 1 ? GATE : k === 0 ? LOFT_TURN : undefined;
    if (gap) {
      poles(s, [[x, y, from + .1], [x, y, gap[0]]], `terrace${k}`);
      poles(s, [[x, y, gap[1]], ...corner], `terrace${k}`);
    } else poles(s, [[x, y, from + .1], ...corner], `terrace${k}`);
    // a lamp of oiled paper on the last house's end wall, or the path comes down into the dark
    if (k < 3) { const lx = front - 2.7, lz = from + .34, up = y + 2.15; s.tube([[lx, up + .22, from - .1], [lx, up + .22, lz], [lx, up + .1, lz]], .014, OLD, 5); lantern(s, [lx - .1, up - .22, lz - .1], [lx + .1, up + .1, lz + .1]); if (k < 2) s.lamp({ at: [lx + .1, up - .1, lz + .5], colour: [1, .68, .36], power: 15, reach: 5.5, kind: 'lamp' }); }
    // trays of greens that dry on a trestle by the rock
    const high = y + .72, a = from + .5, b = from + (k ? 3.9 : 1.75), mid = back + (k ? 1.3 : .62); for (const e of [-.26, .26]) s.tube([[mid + e, high, a - .15], [mid + e, high, b + .15]], .032, wood(1.1), 6, true); for (const z of [a, b]) for (const e of [-1, 1]) s.tube([[mid + e * .34, y, z], [mid + e * .2, high + .03, z]], .028, OLD, 5);
    for (let z = a + .36, i = 0; z < b; z += .82, i++) { const c = luck('tray', k * 9 + i); s.tube([[mid + (c - .5) * .1, high + .03, z], [mid + (c - .5) * .1, high + .075, z]], .37, wood(1.3 + c * .3), 14, true); s.tube([[mid + (c - .5) * .1, high + .07, z], [mid + (c - .5) * .1, high + .1, z]], .31, { scan: 'plain', tint: c < .5 ? [.34, .36, .12] : [.5, .26, .1], wet: .05, grime: .3 }, 12, true); }
  }
}
/** the terraces' rails, solid as they are drawn: along the drop, and at the end where the ground is far below (on the lowest, up to the gap where the path comes in) */
export const terraceRails = (): Solid[] => TERRACES.flatMap(({ front, deep, from, to, y }, k): Solid[] => {
  const x = front - .1, end = to - .08, inner = k ? front - deep + .9 : -174.3, box = (cx: number, cz: number, hx: number, hz: number): Solid => ({ x: cx, y: y + .53, z: cz, hx, hy: .53, hz, tone: 'wall' });
  const along = (a: number, b: number): Solid => box(x, (a + b) / 2, .045, (b - a) / 2);
  const gap = k === TERRACES.length - 1 ? GATE : k === 0 ? LOFT_TURN : undefined;
  return [...(gap ? [along(from, gap[0]), along(gap[1], end)] : [along(from, end)]), box((x + inner) / 2, end, (x - inner) / 2, .045),
    // (over the topmost one's end the tool lays no edge, for the felt floors don't reach it)
    ...(k === TERRACES.length - 1 ? [edge([(x + inner) / 2, y + 1, end, (x - inner) / 2, 7, 0])] : [])];
});
