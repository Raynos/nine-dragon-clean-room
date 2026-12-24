// What only the round hall has: the passage from the nave with its steps, the pillars' dress, the lamps that go up them into the dark, the stopped clock over the ticket offices; and the station's
// own things, which its look puts there (look.ts).
import type { Solid } from '../../core/place';
import type { FirstStationName } from '../../look/catalogue/first-station';
import type { StationName } from '../../look/catalogue/station';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { GOLD, KERB, RED, STONE, WARM } from '../quarter';
import { MID, OPENING, PASSAGE as P, R, ROOM, Y, along, on } from './where';

const TILES: Paint = { scan: 'tile-worn', tint: [.95, .88, .7], wet: .6, grime: .7 }, BAND: Paint = { scan: 'tile-worn', tint: [.3, .62, .5], wet: .6, grime: .6 }, VAULT: Paint = { scan: 'concrete-stained', tint: [.62, .57, .5], wet: .3, grime: 1 }, IRON: Paint = { scan: 'metal-green', tint: [.3, .42, .38], wet: .7, grime: .7 }, PAVED: Paint = { scan: 'paving-slabs', tint: [.84, .8, .74], wet: .4, grime: .6 };
export const PILLARS = Array.from({ length: 16 }, (_, i) => 11.25 + i * 22.5);
/** the pole of the clock, and how high its faces hang */ export const CLOCK = { up: 5.2, half: 1.15 } as const;
export const DIALS: readonly (readonly [FirstStationName, V3, number])[] = [0, 90, 180, 270].flatMap((d) => { const [x, z] = on(d, CLOCK.half + .04); return [['high-dial', [x, Y + CLOCK.up, z] as V3, d] as const]; });
/** from the station's stores: which, at what angle, how far from the middle, how it is turned against that */
export const THINGS: readonly (readonly [StationName, number, number, number])[] = [
  ...[0, 90, 180, 270].map((d) => ['ticket-office', d, 2.6, 0] as const), ['news-stand', -11, 14.4, 0], ['news-stand', 157.5, 16.8, 0], ['platform-cart', 90, 17, 70], ['sack-truck', 28, 17.2, 20], ['station-bench', 0, 6.4, 0], ['station-bench', 90, 6.4, 0], ['station-bench', 180, 6.6, 0], ['post-clock', -146.2, 26.6, 180], ['litter-bin', 11, 14.4, 0], ['litter-bin', -129, 27.8, 180], ['fuchsia', 5, 27.9, 180],
];
const mid = (a: number, b: number): number => (a + b) / 2;
/** Everything of the passage lies along its own line: `at` is a place in it, x to the right of whoever comes in from the hall. (Turned so that its +z runs away from the hall) */
function passage(b: Block): void {
  const s = b.walls, h = P.half, floor = (t: number): number => (t >= P.head ? P.top : t <= P.foot ? Y : Y + (P.top - Y) * (t - P.foot) / (P.head - P.foot));
  s.at([MID.x, 0, MID.z], P.deg, () => {
    s.box([-h - .3, Y - .3, P.hall - .2], [h + .3, Y, P.foot], PAVED, { skip: 'yz' }); s.box([-h - .3, P.top - .3, P.head], [h + .3, P.top, P.end + 1.5], PAVED, { skip: 'yz' });
    const run = (P.head - P.foot) / P.steps, rise = (P.top - Y) / P.steps; for (let i = 0; i < P.steps; i++) s.box([-h, Y - .1, P.foot + i * run], [h, Y + (i + 1) * rise, P.foot + (i + 1) * run + .02], KERB, { skip: 'yZ', bevel: .015 });
    for (const side of [-1, 1]) {
      const wall = (a: number, z: number, low: number, high: number): void => { const x = side < 0 ? [-h - .3, -h] : [h, h + .3]; s.box([x[0]!, low - .3, a], [x[1]!, low + .5, z], KERB, { skip: 'y' }); s.box([x[0]! + (side > 0 ? .03 : 0), low + .5, a], [x[1]! - (side < 0 ? .03 : 0), low + 2.3, z], TILES, { skip: 'yY' }); s.box([x[0]!, low + 2.3, a], [x[1]!, low + 2.6, z], BAND, { bevel: .02 }); s.box([x[0]! + (side > 0 ? .03 : 0), low + 2.6, a], [x[1]! - (side < 0 ? .03 : 0), high, z], TILES, { skip: 'yY' }); };
      wall(P.hall, P.foot, Y, Y + P.high); wall(P.foot, P.head, Y, P.top + P.high); wall(P.head, side > 0 ? P.end - 1.2 : P.end - 1.2, P.top, P.top + P.high);
      s.tube([[side * (h - .12), Y + .95, P.foot - .3], [side * (h - .12), P.top + .95, P.head + .3]], .035, GOLD, 8, true);
    }
    s.box([-h - .3, Y + P.high, P.hall - .2], [h + .3, Y + P.high + .4, P.foot], VAULT, { skip: 'z' }); s.quad([-h, Y + P.high, P.foot], [h, Y + P.high, P.foot], [h, P.top + P.high, P.head], [-h, P.top + P.high, P.head], VAULT, { normal: [0, -1, 0] });
    for (let t = P.hall + 2; t < P.end; t += 4.6) { const f = floor(t); s.box([-h, f + P.high - .34, t - .18], [h, f + P.high, t + .18], STONE, { skip: 'Y' }); s.box([-.5, f + P.high - .46, t - .12], [.5, f + P.high - .34, t + .12], { ...GOLD, tint: [2.6, 2, 1.1] }, { bevel: .02 }); s.lamp({ at: [0, f + P.high - .7, t], colour: WARM, power: 26, reach: 8, kind: 'lamp' }); }
    // its mouth in the hall: an arch of stone, a board under a lamp
    s.box([-h - 1, Y, P.hall - .5], [-h, Y + P.high + 1.6, P.hall + .1], STONE, { bevel: .04 }); s.box([h, Y, P.hall - .5], [h + 1, Y + P.high + 1.6, P.hall + .1], STONE, { bevel: .04 }); s.box([-h, Y + P.high - .2, P.hall - .5], [h, Y + P.high + 1.6, P.hall + .1], RED, { bevel: .03 }); s.box([-h - 1.2, Y + P.high + 1.6, P.hall - .7], [h + 1.2, Y + P.high + 1.95, P.hall + .1], KERB, { bevel: .04 });
    s.lamp({ at: [0, Y + P.high + .4, P.hall - 1.6], colour: WARM, power: 30, reach: 9, kind: 'lamp' });
  });
  const [bx, bz] = on(P.deg, P.hall - .54); b.draw('board', [bx, Y + P.high + .1, bz], P.deg + 180, { seed: 1311, wide: 4.6, high: 1.1, sign: 'kowloon-wide', open: true });
}
/** the room between the nave and the passage */
function room({ walls: s }: Block): void {
  const { x0, x1, z0, z1 } = ROOM, y = P.top, top = y + ROOM.high; s.box([x0, y - .3, z0 - .1], [x1, y - .004, z1], PAVED, { skip: 'y' }); s.box([x0 - .3, top, z0], [x1 + .3, top + .3, z1 + .3], VAULT);
  const side = (lo: V3, hi: V3): void => { s.box([lo[0], y - .2, lo[2]], [hi[0], y + 2.3, hi[2]], TILES, { skip: 'y' }); s.box([lo[0] - .02, y + 2.3, lo[2] - .02], [hi[0] + .02, y + 2.6, hi[2] + .02], BAND, { bevel: .02 }); s.box([lo[0], y + 2.6, lo[2]], [hi[0], top, hi[2]], TILES, { skip: 'yY' }); };
  side([x0 - .3, y, z0], [x0, top, z1]); side([x0, y, z1], [MOUTH.x0, top, z1 + .3]); side([x1, y, z0], [x1 + .3, top, MOUTH.z1]); side([OPENING.x1, y, z0 + .001], [x1, top, z0 + .25]); side([x0, y, z0 + .001], [OPENING.x0, top, z0 + .25]);
  // the frame of the opening, on both sides of the nave's wall
  for (const x of [OPENING.x0, OPENING.x1]) s.box([x - .2, y, OPENING.z0 - .12], [x + .2, y + OPENING.high, OPENING.z1 + .3], RED, { bevel: .03 }); s.box([OPENING.x0 - .4, y + OPENING.high - .1, OPENING.z0 - .16], [OPENING.x1 + .4, y + OPENING.high + .3, OPENING.z1 + .32], GOLD, { bevel: .03 });
  s.lamp({ at: [mid(x0, OPENING.x1), y + 3.4, mid(z0, z1)], colour: WARM, power: 30, reach: 9, kind: 'lamp' }); s.lamp({ at: [mid(OPENING.x0, OPENING.x1), y + 3.2, OPENING.z0 - 1], colour: WARM, power: 24, reach: 8, kind: 'lamp' });
}
/** where the passage's two walls go through the room's: so far the room's walls reach, a hand further, and nobody looks past them into the rock */
const [SIN, COS] = [Math.sin(P.deg * Math.PI / 180), Math.cos(P.deg * Math.PI / 180)], MOUTH = { x0: along((ROOM.z1 - MID.z + SIN * P.half) / COS, P.half)[0] + .1, z1: along((ROOM.x1 - MID.x + COS * P.half) / SIN, -P.half)[1] + .1 } as const;
function pillars({ walls: s }: Block): void {
  for (const [i, d] of PILLARS.entries()) { const [x, z] = on(d, R.pillar), h = R.half; s.at([x, Y, z], d, () => {
    s.box([-h - .16, 0, -h - .16], [h + .16, .55, h + .16], KERB, { skip: 'y', bevel: .04 }); s.box([-h - .05, .55, -h - .05], [h + .05, 2.5, h + .05], TILES, { skip: 'yY' }); s.box([-h - .1, 2.5, -h - .1], [h + .1, 2.8, h + .1], RED, { bevel: .03 }); s.box([-h - .07, 4.35, -h - .07], [h + .07, 4.55, h + .07], GOLD, { bevel: .02 });
    // to the market a lantern on every second one
    if (i % 2 === 0) { s.tube([[0, 3.7, -h], [0, 4, -h - .5], [0, 4, -h - .8]], .04, IRON, 6); s.box([-.2, 3.45, -h - 1], [.2, 3.95, -h - .6], { ...GOLD, tint: [3, 2.1, 1] }, { bevel: .05 }); s.lamp({ at: [0, 3.2, -h - 1.2], colour: WARM, power: 40, reach: 13, kind: 'lamp' }); }
    // rings of iron, and every second one a lamp on an arm, up into the dark
    for (const y of [10, 20, 30, 40]) s.box([-h - .06, y, -h - .06], [h + .06, y + .35, h + .06], IRON, { bevel: .03 });
    if (i % 2) for (const [n, y] of [i % 4 === 1 ? 15 : 27].entries()) { const v = n % 2 ? 1 : -1; s.tube([[0, y, v * h], [0, y + .5, v * (h + .5)], [0, y + .5, v * (h + 1.2)]], .05, IRON, 6); s.box([-.3, y + .2, v * (h + 1.2) - .3], [.3, y + .46, v * (h + 1.2) + .3], { ...GOLD, tint: [2.8, 1.9, .9] }, { bevel: .05 }); s.lamp({ at: [0, y - .1, v * (h + 1.5)], colour: WARM, power: 46, reach: 15, kind: 'lamp' }); }
  }); }
}
/** a pole in the middle of the ticket offices, and four faces on it that stopped long ago */
function clock({ walls: s }: Block): void {
  const { up, half: h } = CLOCK, y = Y + up; s.at([MID.x, 0, MID.z], 0, () => {
    s.box([-1.7, Y, -1.7], [1.7, Y + .3, 1.7], KERB, { skip: 'y', bevel: .03 }); s.tube([[0, Y, 0], [0, y, 0]], .28, IRON, 12); s.box([-h, y - .1, -h], [h, y + 2.6, h], RED, { bevel: .04 }); s.box([-h - .25, y + 2.6, -h - .25], [h + .25, y + 2.85, h + .25], GOLD, { bevel: .04 }); s.box([-h - .15, y - .3, -h - .15], [h + .15, y - .1, h + .15], GOLD, { bevel: .03 });
    for (const [x, z] of [[2.4, 2.4], [-2.4, -2.4]] as const) s.lamp({ at: [x, y - .6, z], colour: WARM, power: 60, reach: 15, kind: 'lamp' });
  });
}
export const more = (b: Block): void => { passage(b); room(b); pillars(b); clock(b); };
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, deg: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) } });
/** a block of the passage: from t to t, from side to side, from height to height */
const lies = (t0: number, t1: number, a: number, b: number, y0: number, y1: number, tone: Solid['tone'] = 'wall'): Solid => { const [x, z] = along(mid(t0, t1), mid(a, b)); return box(x, mid(y0, y1), z, (b - a) / 2, (y1 - y0) / 2, (t1 - t0) / 2, P.deg, tone); };
export function also(): Solid[] {
  const h = P.half, run = (P.head - P.foot) / P.steps, rise = (P.top - Y) / P.steps, { x0, x1, z0, z1 } = ROOM, flat = (a: number, b: number, c: number, d: number, lo: number, hi: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: mid(a, b), y: mid(lo, hi), z: mid(c, d), hx: (b - a) / 2, hy: (hi - lo) / 2, hz: (d - c) / 2 });
  return [
    lies(P.hall - .4, P.foot, -h, h, Y - .4, Y, 'floor'), lies(P.head, P.end + 1.5, -h, h, P.top - .4, P.top, 'floor'), ...Array.from({ length: P.steps }, (_, i) => lies(P.foot + i * run, P.foot + (i + 1) * run + .02, -h, h, Y - .3, Y + (i + 1) * rise, 'floor')),
    ...[-1, 1].flatMap((v) => [lies(P.hall - .4, P.end - 1.2, v < 0 ? -h - .3 : h, v < 0 ? -h : h + .3, Y - .3, P.top + P.high)]), lies(P.hall, P.foot, -h, h, Y + P.high, Y + P.high + .4),
    flat(x0, x1, z0 - 1.3, z1, P.top - .4, P.top, 'floor'), flat(x0 - .3, x0, z0, z1, P.top, P.top + ROOM.high), flat(x0, MOUTH.x0, z1, z1 + .3, P.top, P.top + ROOM.high), flat(x1, x1 + .3, z0, MOUTH.z1, P.top, P.top + ROOM.high), flat(OPENING.x1, x1, z0, z0 + .25, P.top, P.top + ROOM.high),
    ...THINGS.map(([name, d, r, turn]) => { const [w, high, deep] = SIZES[name], [x, z] = on(d, r); return box(x, Y + high / 2, z, w * .46, high / 2, deep * .46, d + turn); }),
  ];
}
/** m: wide, high, deep (the catalogue has them, but the worker shall not fetch it) */
const SIZES: Readonly<Record<StationName, V3>> = { 'news-stand': [1.1, 2.1, .8], 'ticket-office': [2.1, 2.6, 1.4], 'post-clock': [.4, 3.2, .4], 'wall-clock': [.4, .4, .2], 'platform-cart': [1.3, 1, .7], 'station-bench': [1.8, .9, .6], 'stone-bench': [1.6, 1, .5], 'litter-bin': [.5, .7, .5], 'sack-truck': [.5, 1.5, .6], fuchsia: [.6, .7, .6] };
