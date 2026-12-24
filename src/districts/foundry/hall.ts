// The gate foundry: the street's first 24 m under one roof, and the gate in the flood wall at its head. It has a frame of its own, about the gate: +x along
// the gate to the east, +z out into the hall. Its columns stand in the gaps between the city's workshops, and its middle is bare, because mission 10 fights there.
import type { Shape } from '../../look/parts/shape';
import { FLOOR, HOOK } from './where';
import { BRICK, IRON, RUST, SAND, SOOT, STEEL, TIN, WALL, WOOD } from './works';

/** the gate's line: where its zero lies, and how it is turned (degrees) */
export const GATE = { x: -75.63, z: 80.17, turn: 16.6 } as const;
const A = GATE.turn * Math.PI / 180;
/** a place of the hall in the city */
export const inHall = (x: number, z: number, up = 0): readonly [number, number, number] => [GATE.x + Math.cos(A) * x + Math.sin(A) * z, FLOOR + up, GATE.z - Math.sin(A) * x + Math.cos(A) * z];
/** the way of the pumps, the free width at the gate, how far the roof reaches and how high it is */
export const HALL = { axis: 3.8, x0: -4.8, x1: 11.4, west: -5, east: 12.5, long: 24, high: 18 } as const;
/** the leaf in its frame. It comes down from above: over it stands its housing */
export const LEAF = { x0: -3.2, x1: 10.8, high: 5, over: 10.6 } as const;
/** the columns' middles (z): each in a gap between two workshops */
export const COLUMNS = { west: [4.05, 12.2, 19.9], east: [3.9, 11.9, 20.2] } as const;
/** the casting pit behind its rim, the steel roller, and the front of Lo's house with her small door */
export const PIT = { x0: -3.78, x1: .18, z0: 6.72, z1: 12.28, rim: .4 } as const, DRUM = { x: 6.9, z: 5.6, r: .95, half: 1.5 } as const, HOUSE = { x: 11.75, z0: 4.3, z1: 11.5, high: 5.2, door: 5.6 } as const;
/** the two feet of the old shutter: the city's own, solid */
const FEET = [-9, 9] as const;
/** strips of roof along the hall, and in each how many of its six sheets are gone: through them the noon sun falls on the floor before the gate */
const GONE: readonly (readonly number[])[] = [[], [2, 3], [2, 3, 4], [3], [], [1]];

/** the leaf itself, its foot at 0 and the gate's line at z 0: it hangs in the frame by itself, for once in the story it goes up (runs.ts) */
export function leaf(s: Shape): void {
  s.box([LEAF.x0, .02, -.32], [LEAF.x1, LEAF.high, .32], RUST);
  const n = 7, w = (LEAF.x1 - LEAF.x0) / n; for (let i = 0; i <= n; i++) s.box([LEAF.x0 + i * w - .09, .02, .32], [LEAF.x0 + i * w + .09, LEAF.high, .47], IRON, { bevel: .015, skip: 'z' }); for (const y of [.1, 1.7, 3.3, 4.8]) { s.box([LEAF.x0, y, .32], [LEAF.x1, y + .16, .44], IRON, { skip: 'z' }); for (let i = 0; i < n * 3; i++) s.tube([[LEAF.x0 + (i + .5) * w / 3, y + .08, .43], [LEAF.x0 + (i + .5) * w / 3, y + .08, .47]], .035, STEEL, 6, true); }
}
/** the third roller about its own middle */
export function roller(s: Shape): void { s.tube([[-DRUM.half, 0, 0], [DRUM.half, 0, 0]], DRUM.r, STEEL, 32, true); for (const x of [-1.42, -.5, .5, 1.42]) s.tube([[x - .05, 0, 0], [x + .05, 0, 0]], DRUM.r + .02, RUST, 32, true); }

export function hall(s: Shape, wet: Shape): void {
  const { x0, x1, west, east, long, high, axis } = HALL, zero = [GATE.x, FLOOR, GATE.z] as const;
  wet.at(zero, GATE.turn, () => { wet.quad([-11, -.01, long + .35], [19, -.01, long + .35], [19, -.01, 0], [-11, -.01, 0], { scan: 'concrete-dark', tint: [.5, .45, .42], grime: 1, wet: .45 }); });
  s.at(zero, GATE.turn, () => {
    // the gate: a wall of cast concrete, the leaf in a steel frame, its housing, two chains
    const cast = { ...WALL, scan: 'concrete-cast' }; for (const [a, b] of [[-19.4, LEAF.x0 - .5], [LEAF.x1 + .5, 20]] as const) s.box([a, 0, -.6], [b, high, .5], cast, { skip: 'y' }); s.box([LEAF.x0 - .5, LEAF.over, -.6], [LEAF.x1 + .5, high, .5], cast, { skip: 'xX' });
    for (const x of [LEAF.x0 - .5, LEAF.x1]) s.box([x, 0, -.5], [x + .5, LEAF.over, .75], IRON, { bevel: .04, skip: 'y' });
    s.box([LEAF.x0, LEAF.high + .1, -.4], [LEAF.x1, LEAF.over, .55], SOOT, { skip: 'yY' }); for (let i = 1; i < 6; i++) s.box([LEAF.x0 + i * 2.33 - .1, LEAF.high + .1, .55], [LEAF.x0 + i * 2.33 + .1, LEAF.over, .7], IRON, { skip: 'z' }); s.box([LEAF.x0 - .5, LEAF.high, -.45], [LEAF.x1 + .5, LEAF.high + .5, .8], IRON, { bevel: .03 });
    // the winch room over it: a row of sooty windows with light behind them, dimmer to the sides
    for (let i = 0; i < 8; i++) { const a = LEAF.x0 + .5 + i * 1.65, k = [.05, .1, .035, .2, .13, .24, .07, .04][i]!; s.box([a, 11.5, .5], [a + 1.35, 13.7, .53], { scan: 'plain', tint: [1, .4, .12], glow: k }, { skip: 'z' }); for (const y of [12.2, 12.95]) s.box([a, y, .53], [a + 1.35, y + .05, .57], IRON, { skip: 'z' }); s.box([a + .65, 11.5, .53], [a + .7, 13.7, .57], IRON, { skip: 'z' }); }
    for (const x of [LEAF.x0 + 1.4, LEAF.x1 - 1.4]) { s.tube([[x, LEAF.over + 1.1, .95], [x, LEAF.high - .1, .95]], .05, STEEL, 6); s.tube([[x - .35, LEAF.over + 1.1, .95], [x + .35, LEAF.over + 1.1, .95]], .42, IRON, 14, true); }
    // two caged lamps on the frame's posts, and what they throw on the leaf: the gate is what one comes for
    for (const x of [LEAF.x0 - .25, LEAF.x1 + .25]) { s.box([x - .13, 5.7, .75], [x + .13, 6.15, .98], { scan: 'plain', tint: [1, .5, .16], glow: .5 }, { bevel: .03, skip: 'z' }); for (const k of [-.15, 0, .15]) s.box([x + k - .012, 5.66, .75], [x + k + .012, 6.19, 1.01], IRON, { skip: 'z' }); s.box([x - .2, 6.17, .72], [x + .2, 6.23, 1.12], IRON, { bevel: .01, skip: 'z' }); }
    s.lamp({ at: [(LEAF.x0 + LEAF.x1) / 2, 5.6, 2.4], colour: [1, .5, .2], power: 34, reach: 9, kind: 'lamp' });
    for (const x of FEET) s.box([x - .6, 0, -1.7], [x + .6, .8, 1.7], cast, { bevel: .06, skip: 'y' });
    // two winch houses beside it, over the low stores of the city
    for (const [a, b] of [[-11, x0 + .05], [x1 - .05, 17.6]] as const) { s.box([a, 0, .5], [b, 7.4, 3.62], SOOT, { skip: 'yz' }); s.box([a, 7.4, .5], [b + (b < 0 ? .3 : 0), 7.55, 3.8], TIN, { bevel: .02 }); }
    // columns, trusses, the walls over the workshops with a band left open, and the roof with its holes
    for (const [zs, x] of [[COLUMNS.west, west + .05], [COLUMNS.east, east - .4]] as const) for (const z of zs) { for (const k of [-.24, .2]) s.box([x - .24, 0, z + k], [x + .24, high, z + k + .05], IRON, { skip: 'y' }); s.box([x - .03, 0, z - .2], [x + .03, high, z + .2], IRON, { skip: 'yzZ' }); s.box([x - .4, 0, z - .4], [x + .4, .25, z + .4], SOOT, { bevel: .03, skip: 'y' }); }
    for (const z of [...COLUMNS.west, long]) { s.box([west, high - .3, z - .12], [east, high, z + .12], IRON); s.box([west, high - 1.9, z - .1], [east, high - 1.7, z + .1], IRON); const m = 10, d = (east - west) / m; for (let i = 0; i < m; i++) s.tube([[west + i * d, i % 2 ? high - .3 : high - 1.7, z], [west + (i + 1) * d, i % 2 ? high - 1.7 : high - .3, z]], .05, RUST, 5); }
    for (const [x, low] of [[west, 5.8], [east, 8.6]] as const) { s.box([x - .06, low, .5], [x + .06, 12.4, long], TIN, { skip: 'yY' }); s.box([x - .06, 15.4, .5], [x + .06, high, long], TIN, { skip: 'yY' }); for (let z = 1.6; z < long; z += 1.6) s.box([x - .04, 12.4, z - .03], [x + .04, 15.4, z + .03], IRON, { skip: 'yY' }); }
    const wide = (east - west) / 6, deep = (long - .5) / GONE.length; GONE.forEach((gone, i) => { for (let k = 0; k < 6; k++) if (!gone.includes(k)) s.box([west + k * wide, high, .5 + i * deep], [west + (k + 1) * wide + .02, high + .07, .5 + (i + 1) * deep + .02], TIN); });
    // the chain of the crucible, and the light of what is in it
    s.tube([[HOOK.x, HOOK.up - .02, HOOK.z], [HOOK.x, high - 1.8, HOOK.z]], .035, STEEL, 6); s.lamp({ at: [HOOK.x, HOOK.up + .1, HOOK.z], colour: [1, .4, .12], power: 70, reach: 15, kind: 'lamp' });
    // the way of the pumps: steel rollers let into the floor
    for (const k of [-1.3, 1.3]) s.box([axis + k - .08, 0, .7], [axis + k + .08, .03, long - 1.4], IRON, { skip: 'y' }); for (let z = 1.1; z < long - 1.5; z += .62) s.box([axis - 1.2, 0, z - .09], [axis + 1.2, .025, z + .09], STEEL, { bevel: .02, skip: 'y' });
    // the pit in its rim, with a casting that is still red; the drum on its two blocks
    const { x0: a, x1: b, z0: c, z1: d, rim } = PIT; for (const [p, q, u, v] of [[a, b, c, c + .28], [a, b, d - .28, d], [a, a + .28, c + .28, d - .28], [b - .28, b, c + .28, d - .28]] as const) s.box([p, 0, u], [q, rim, v], BRICK, { bevel: .03, skip: 'y' }); s.box([a + .28, 0, c + .28], [b - .28, .2, d - .28], SAND, { skip: 'yxXzZ' });
    for (let i = 0; i < 4; i++) s.box([a + .75, .2, c + .8 + i * .95], [b - .75, .3, c + 1.15 + i * .95], { scan: 'plain', tint: [1, .13, .02], glow: .42 }, { bevel: .03, skip: 'y' }); s.lamp({ at: [(a + b) / 2, 1.3, (c + d) / 2], colour: [1, .28, .07], power: 85, reach: 14, kind: 'lamp' });
    for (const k of [-1, 1]) s.box([DRUM.x - 1.2, 0, DRUM.z + k * .72 - .13], [DRUM.x + 1.2, .26, DRUM.z + k * .72 + .13], WOOD, { bevel: .02, skip: 'y' });
    // Lo's house: soot black, no sign, one small door that is newer than all round it, and a thin light over the lintel
    s.at([HOUSE.x, 0, 0], -90, () => { const h = HOUSE, m = h.door; s.box([h.z0, 0, -.3], [h.z1, h.high, 0], SOOT, { skip: 'y' }); s.box([m - .62, 0, 0], [m + .62, 2.32, .06], WOOD, { bevel: .02, skip: 'yz' }); s.box([m - .48, .05, .06], [m + .48, 2.16, .1], { ...WOOD, tint: [.95, .7, .5], grime: .3 }, { bevel: .01, skip: 'z' }); s.tube([[m + .36, 1.02, .12], [m + .36, 1.2, .12]], .02, STEEL, 6, true); s.box([m - .9, 0, 0], [m + .9, .1, .7], cast, { bevel: .02, skip: 'yz' }); s.box([h.z0 - .1, h.high, -.4], [h.z1 + .1, h.high + .12, .5], TIN, { bevel: .02 }); s.box([m - .4, 2.42, .02], [m + .4, 2.47, .08], { scan: 'plain', tint: [1, .7, .4], glow: .6 }); s.lamp({ at: [m, 2.3, .6], colour: [1, .68, .38], power: 14, reach: 6, kind: 'lamp' }); });
  });
}
export interface Part { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const span = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Part => { const [x, , z] = inHall((x0 + x1) / 2, (z0 + z1) / 2); return { x, y: FLOOR + (y0 + y1) / 2, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, yaw: A }; };
/** what of it one bumps into: above all the whole line of the gate, from the flood wall to the flood wall */
export const hallSolids = (): Part[] => [
  span(-19.4, 0, -.6, 26.5, HALL.high, .5), span(-11, 0, .5, HALL.x0 + .05, 7.5, 3.62), span(HALL.x1 - .05, 0, .5, 17.6, 7.5, 3.62), ...FEET.map((x) => span(x - .6, 0, -1.7, x + .6, .8, 1.7)),
  ...COLUMNS.west.map((z) => span(HALL.west - .35, 0, z - .4, HALL.west + .45, HALL.high, z + .4)), ...COLUMNS.east.map((z) => span(HALL.east - .8, 0, z - .4, HALL.east, HALL.high, z + .4)),
  span(10.35, 0, 14, 11.45, 1.3, 15.2), span(10.2, 0, 16.5, 11.2, 1.2, 18.7), span(-3.5, 0, 20.8, -2.3, .95, 22.4), span(PIT.x0, 0, PIT.z0, PIT.x1, PIT.rim, PIT.z1), span(HOUSE.x, 0, HOUSE.z0, HOUSE.x + .3, HOUSE.high, HOUSE.z1),
];
/** and for the light alone: the walls over the workshops, and the sheets of the roof that are left */
export const hallShade = (): Part[] => {
  const { west, east, long, high } = HALL, wide = (east - west) / 6, deep = (long - .5) / GONE.length;
  return [...([[west, 5.8], [east, 8.6]] as const).flatMap(([x, low]) => [span(x - .06, low, .5, x + .06, 12.4, long), span(x - .06, 15.4, .5, x + .06, high, long)]),
    ...GONE.flatMap((gone, i) => { const runs: [number, number][] = []; for (let k = 0; k < 6; k++) if (!gone.includes(k)) { const l = runs.at(-1); if (l && l[1] === k) l[1] = k + 1; else runs.push([k, k + 1]); } return runs.map(([a, b]) => span(west + a * wide, high, .5 + i * deep, west + b * wide, high + .1, .5 + (i + 1) * deep)); })];
};
