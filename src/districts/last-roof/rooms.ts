// The rooms under the last roof as they are drawn and as they stop him: lining, stairs, rails round every opening, walls across, machines. What moves is in moving.ts.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape } from '../../look/parts/shape';
import { GOLD, RED, WARM } from '../quarter';
import { ACROSS, BELTS, DEEP, DOOR, FLIGHTS, FLOORS, GALLERY, GAP, HOLES, LIFTS, LINED, RAMS, ROOF, SLAB, STANDS, STEP, WIDE, endOf, lane, stepsOf, x, z, type Hole } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.42, .6, .52], wet: .5, grime: .7 }, DARK: Paint = { scan: 'metal-green', tint: [.2, .22, .22], wet: .5, grime: .8 }, PLANK: Paint = { scan: 'wood-planks', tint: [.8, .62, .42], wet: .2, grime: .6 }, FOOT: Paint = { scan: 'concrete-stained', tint: [.5, .52, .5], wet: .3, grime: 1 };
/** the wall over the foot, floor by floor: from the cold green of the pumps to the red and gold of the hall on top */
const WALLS: readonly [number, number, number][] = [[.5, .66, .6], [.62, .66, .54], [.72, .6, .44], [.74, .54, .42], [.46, .58, .66], [.66, .48, .5], [.6, .58, .7], [.86, .72, .5], [.86, .3, .2]];
type B6 = readonly [a0: number, a1: number, y0: number, y1: number, c0: number, c1: number];
const solid = ([a0, a1, y0, y1, c0, c1]: B6, tone: 'wall' | 'floor' = 'wall'): Solid => ({ tone, x: x((a0 + a1) / 2), y: (y0 + y1) / 2, z: z((c0 + c1) / 2), hx: (a1 - a0) / 2, hy: (y1 - y0) / 2, hz: (c1 - c0) / 2 });
const draw = (s: Shape, [a0, a1, y0, y1, c0, c1]: B6, p: Paint, o = {}): void => { s.box([x(a0), y0, z(c0)], [x(a1), y1, z(c1)], p, o); };
const HIGH = 1.1, /** its middle, x */ PLANK_AT = -206.4;

/** the lining of all nine, with the doorway */
const lining = (i: number): B6[] => { const y0 = FLOORS[i]!, y1 = FLOORS[i + 1]! - SLAB, t = LINED - .08; return [[t, LINED, y0, y1, 0, DEEP], [WIDE - LINED, WIDE - t, y0, y1, 0, DEEP], [0, WIDE, y0, y1, DEEP - LINED, DEEP - t], ...(i ? [[0, WIDE, y0, y1, t, LINED] as B6] : [[0, DOOR.a0, y0, y1, t, LINED], [DOOR.a1, WIDE, y0, y1, t, LINED], [DOOR.a0, DOOR.a1, y0 + DOOR.high, y1, t, LINED]] as B6[])]; };
const across = (): B6[] => ACROSS.flatMap(({ i, a, c0, c1, door: [d0, d1] }): B6[] => { const y0 = FLOORS[i]!, y1 = FLOORS[i + 1]! - SLAB; return [[a - .1, a + .1, y0, y1, c0, d0], [a - .1, a + .1, y0, y1, d1, c1], [a - .1, a + .1, y0 + 2.7, y1, d0, d1]]; });
/** rails, each a run at one height: along a (c0 = c1) or along c (a0 = a1) */
type Run = readonly [y: number, a0: number, a1: number, c0: number, c1: number];
const round = (h: Hole): Run[] => {
  const y = FLOORS[h.i]!, f = FLIGHTS.find((q) => q.y1 === y && q.id !== 'ledge'), lift = LIFTS.find((l) => l.high === y);
  // a stair's opening is free at its head; a lift's at the side where one steps off, and there a gate stands (moving.ts)
  if (lift) { const back = lift.off > 0 ? h.a0 : h.a1; return [[y, h.a0, h.a1, h.c0, h.c0], [y, h.a0, h.a1, h.c1, h.c1], [y, back, back, h.c0, h.c1]]; }
  const inner = f!.side === 'n' ? h.c1 : h.c0, foot = f!.way > 0 ? h.a0 : h.a1; return [[y, h.a0, h.a1, inner, inner], [y, foot, foot, h.c0, h.c1]];
};
const RUNS: readonly Run[] = [...HOLES.flatMap(round), [GALLERY.y, GALLERY.west, GALLERY.west, 15.6, DEEP - LINED], [GALLERY.y, GALLERY.east, GALLERY.east, LINED, 3]];
const flights = (): B6[] => FLIGHTS.flatMap((f) => { const [c0, c1] = lane(f); return Array.from({ length: stepsOf(f) }, (_, k): B6 => { const a = f.a + f.way * k * STEP.on, b = a + f.way * STEP.on, y = f.y0 + (k + 1) * STEP.up; return [Math.min(a, b), Math.max(a, b), y - .2, y, c0, c1]; }); });
/** a stair's own rail, in pieces of eight steps */
const beside = (): B6[] => FLIGHTS.flatMap((f) => { const [c0, c1] = lane(f), c = f.side === 'n' ? c1 : c0, n = stepsOf(f), out: B6[] = []; for (let k = 0; k < n; k += 6) { const e = Math.min(n, k + 6), a = f.a + f.way * k * STEP.on, b = f.a + f.way * e * STEP.on; out.push([Math.min(a, b), Math.max(a, b), f.y0 + (k + 1) * STEP.up, f.y0 + e * STEP.up + HIGH, c - .04, c + .04]); } return out; });
const galleries = (): B6[] => [[LINED, GALLERY.west, GALLERY.y - .3, GALLERY.y, LINED, DEEP - LINED], [GALLERY.east, WIDE - LINED, GALLERY.y - .3, GALLERY.y, LINED, DEEP - LINED]];
/** (the tower stands on stilts: its lowest room has no floor of the city's under it) */ const BASE: B6 = [.02, WIDE - .02, FLOORS[0] - .3, FLOORS[0], .02, DEEP - .02];
/** the boards from the rock to the door, and the rails on both sides of them */
const SILL = { x0: -201.7, x1: -198.3, z0: -161.2, z1: z(.2), y: FLOORS[0] } as const;
const sides: readonly (readonly [number, number, number, number])[] = [[GAP.from[0], GAP.from[1], x(DOOR.a1), DOOR.face], [GAP.to[0], GAP.to[1], x(DOOR.a0), DOOR.face]];

export const solids = (): Solid[] => [
  ...Array.from({ length: ROOF }, (_, i) => lining(i)).flat().map((b) => solid(b)), ...across().map((b) => solid(b)), ...flights().map((b) => solid(b, 'floor')), ...beside().map((b) => solid(b)), ...galleries().map((b) => solid(b, 'floor')), solid(BASE, 'floor'),
  ...RUNS.map(([y, a0, a1, c0, c1]) => solid([a0 - .04, a1 + .04, y, y + HIGH, c0 - .04, c1 + .04])), ...STANDS.map(([i, a0, a1, c0, c1, high]) => solid([a0, a1, FLOORS[i]!, FLOORS[i]! + high, c0, c1])),
  { tone: 'floor', x: (SILL.x0 + SILL.x1) / 2, y: SILL.y - .1, z: (SILL.z0 + SILL.z1) / 2, hx: (SILL.x1 - SILL.x0) / 2, hy: .1, hz: (SILL.z1 - SILL.z0) / 2 },
  ...sides.map(([ax, az, bx, bz]): Solid => { const t = Math.atan2(bx - ax, bz - az); return { tone: 'wall', x: (ax + bx) / 2, y: SILL.y + 1.3, z: (az + bz) / 2, hx: .05, hy: 1.3, hz: Math.hypot(bx - ax, bz - az) / 2, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; }),
];

function rail(s: Shape, [y, a0, a1, c0, c1]: Run): void { const long = Math.hypot(a1 - a0, c1 - c0), n = Math.max(1, Math.round(long / 1.6)); for (const up of [.55, HIGH]) s.tube([[x(a0), y + up, z(c0)], [x(a1), y + up, z(c1)]], .035, up > 1 ? RED : IRON, 6, true); for (let k = 0; k <= n; k++) s.tube([[x(a0 + (a1 - a0) * k / n), y, z(c0 + (c1 - c0) * k / n)], [x(a0 + (a1 - a0) * k / n), y + HIGH, z(c0 + (c1 - c0) * k / n)]], .03, IRON, 5); }
function stand(s: Shape, [i, a0, a1, c0, c1, high, what]: (typeof STANDS)[number], n: number): void {
  const y = FLOORS[i]!, a = (a0 + a1) / 2, c = (c0 + c1) / 2, w = a1 - a0, d = c1 - c0;
  if (what === 'crates') { draw(s, [a0, a1, y, y + high * .55, c0, c1], PLANK, { bevel: .02 }); draw(s, [a0 + w * .12, a1 - w * .2, y + high * .55, y + high, c0 + d * .1, c1 - d * .15], { ...PLANK, tint: [.9, .5, .32] }, { bevel: .02 }); return; }
  if (what === 'bench') { draw(s, [a0, a1, y + high - .07, y + high, c0, c1], PLANK, { bevel: .01 }); for (const k of [a0 + .12, a1 - .2]) draw(s, [k, k + .08, y, y + high - .07, c0 + .04, c1 - .04], DARK); return; }
  if (what === 'pillar') { draw(s, [a0, a1, y, y + high, c0, c1], RED); for (const up of [.5, 3, 6]) draw(s, [a0 - .06, a1 + .06, y + up, y + up + .22, c0 - .06, c1 + .06], GOLD, { bevel: .03 }); return; }
  if (what === 'tank') { s.tube([[x(a), y + .3, z(c)], [x(a), y + high - .3, z(c)]], w * .47, { ...IRON, tint: [.7, .3, .2] }, 20, true); for (const up of [.5, high / 2, high - .6]) s.tube([[x(a), y + up, z(c)], [x(a), y + up + .1, z(c)]], w * .49, GOLD, 20, true); draw(s, [a0, a1, y, y + .3, c0, c1], FOOT); s.tube([[x(a), y + high - .3, z(c)], [x(a), FLOORS[i + 1]! - SLAB, z(c)]], .16, IRON, 8); return; }
  if (what === 'stove') { draw(s, [a0, a1, y, y + high, c0, c1], DARK, { bevel: .03 }); s.tube([[x(a), y + high, z(c)], [x(a), FLOORS[i + 1]! - SLAB, z(c)]], .12, DARK, 8); s.quad([x(a0 + .25), y + .2, z(c1) + .01], [x(a1 - .25), y + .2, z(c1) + .01], [x(a1 - .25), y + .55, z(c1) + .01], [x(a0 + .25), y + .55, z(c1) + .01], { scan: 'plain', tint: [3, 1, .25], glow: .6 }); return; }
  // a machine: its bed, a body with ribs, two drums on top, dials, and pipes up into the floor above
  draw(s, [a0, a1, y, y + .35, c0, c1], FOOT, { bevel: .03 }); draw(s, [a0 + .3, a1 - .3, y + .35, y + high * .72, c0 + .3, c1 - .3], IRON, { bevel: .06 });
  const ribs = Math.max(2, Math.round(w / .9)); for (let k = 0; k <= ribs; k++) { const q = a0 + .3 + (w - .6) * k / ribs; draw(s, [q - .06, q + .06, y + .35, y + high * .76, c0 + .2, c1 - .2], DARK); }
  for (const k of [.3, .7]) { s.tube([[x(a0 + w * k), y + high * .8, z(c0 + .5)], [x(a0 + w * k), y + high * .8, z(c1 - .5)]], high * .2, { ...IRON, tint: [.62, .24, .16] }, 16, true); s.tube([[x(a0 + w * k), y + high * .8, z(c0 + d * .3)], [x(a0 + w * k), FLOORS[i + 1]! - SLAB, z(c0 + d * .3)]], .13, n % 2 ? GOLD : IRON, 8); }
  for (const k of [-.5, 0, .5]) s.tube([[x(a + k), y + high * .5, z(c1 - .3)], [x(a + k), y + high * .5, z(c1 - .2)]], .16, GOLD, 14, true);
}
export function more(b: Block): void {
  const s = b.walls; draw(s, BASE, { ...FOOT, tint: [.6, .58, .54] });
  for (let i = 0; i < ROOF; i++) {
    const y0 = FLOORS[i]!, y1 = FLOORS[i + 1]! - SLAB, foot = 1.5, paint: Paint = { scan: 'plaster-pink', tint: WALLS[i]!, wet: .3, grime: 1 }, tiles: Paint = { scan: 'metal-green', tint: [WALLS[i]![0] * .5, WALLS[i]![1] * .5, WALLS[i]![2] * .5], wet: .5, grime: .9 };
    for (const w of lining(i)) { const [a0, a1, b0, b1, c0, c1] = w; if (b0 === y0) { draw(s, [a0, a1, b0, Math.min(b1, y0 + foot), c0, c1], tiles, { skip: 'yY' }); draw(s, [a0, a1, y0 + foot, b1, c0, c1], paint, { skip: 'yY' }); } else draw(s, w, paint, { skip: 'Y' }); }
    // posts in the walls and beams under the floor above, so that one sees what carries it all
    for (let k = 0; k <= 6; k++) { const a = LINED + .15 + (WIDE - 2 * LINED - .3) * k / 6, holes = HOLES.filter((h) => h.i === i + 1 && a > h.a0 - .2 && a < h.a1 + .2); for (const c of [LINED, DEEP - LINED - .16]) if (!(i === 0 && c === LINED && a > DOOR.a0 - .2 && a < DOOR.a1 + .2)) draw(s, [a - .11, a + .11, y0, y1, c, c + .16], DARK); if (!holes.length) draw(s, [a - .12, a + .12, y1 - .34, y1, LINED, DEEP - LINED], DARK, { skip: 'Y' }); }
    // a pipe along each long wall, and four lamps, fewer where a wall goes across
    for (const c of [LINED + .3, DEEP - LINED - .3]) s.tube([[x(LINED), y1 - .7, z(c)], [x(WIDE - LINED), y1 - .7, z(c)]], .1, i % 2 ? GOLD : IRON, 8);
    for (const a of [6.6, 20.6]) for (const c of [5.6, 13]) { const h = Math.min(y1 - .4, y0 + (i === 4 ? 10.6 : 4.6)); /* (over the galleries, not under them) */ s.tube([[x(a), y1, z(c)], [x(a), h + .3, z(c)]], .02, DARK, 4); s.tube([[x(a), h + .05, z(c)], [x(a), h + .32, z(c)]], .3, i === 8 ? GOLD : IRON, 14, true); s.quad([x(a) - .2, h + .04, z(c) + .2], [x(a) - .2, h + .04, z(c) - .2], [x(a) + .2, h + .04, z(c) - .2], [x(a) + .2, h + .04, z(c) + .2], { scan: 'plain', tint: [4, 2.6, 1.2], glow: .8 }); s.lamp({ at: [x(a), h - .1, z(c)], colour: i === 4 || i === 6 ? [.72, .86, 1] : WARM, power: i === 8 ? 52 : i === 4 ? 70 : 40, reach: i === 4 ? 17 : 13, kind: 'lamp' }); }
  }
  for (const w of across()) draw(s, w, { scan: 'plaster-pink', tint: [.6, .52, .44], wet: .3, grime: 1 }); for (const { i, a, door: [d0, d1] } of ACROSS) for (const c of [d0, d1]) draw(s, [a - .16, a + .16, FLOORS[i]!, FLOORS[i]! + 2.8, c - .08, c + .08], RED);
  for (const q of flights()) draw(s, [q[0], q[1], q[3] - .06, q[3], q[4], q[5]], IRON); for (const f of FLIGHTS) { const [c0, c1] = lane(f), end = endOf(f); for (const c of [c0 + .05, c1 - .05]) { s.tube([[x(f.a), f.y0 - .05, z(c)], [x(end), f.y1 - .22, z(c)]], .09, DARK, 6); s.tube([[x(f.a), f.y0 + HIGH, z(c)], [x(end), f.y1 + HIGH, z(c)]], .035, RED, 6); } for (let k = 0; k <= stepsOf(f); k += 6) { const a = f.a + f.way * k * STEP.on, y = f.y0 + k * STEP.up, c = f.side === 'n' ? c1 - .05 : c0 + .05; s.tube([[x(a), y, z(c)], [x(a), y + HIGH, z(c)]], .025, IRON, 5); } }
  for (const g of galleries()) { draw(s, g, PLANK); draw(s, [g[0], g[1], g[2] - .25, g[2], g[4], g[5]], DARK); } for (const r of RUNS) rail(s, r); STANDS.forEach((q, n) => { stand(s, q, n); });
  // the beds of the belts, the slots the rams go in, and the rails the hanging boards hang from
  for (const c of BELTS.lanes) for (const e of [c - BELTS.half, c + BELTS.half]) draw(s, [BELTS.a0 - .3, BELTS.a1 + .3, FLOORS[2], FLOORS[2] + .06, e - .06, e + .06], GOLD); for (const a of RAMS.a) for (const e of [-RAMS.hx - .1, RAMS.hx + .02]) draw(s, [a + e, a + e + .08, FLOORS[6], FLOORS[6] + .03, 2.8, 15.8], GOLD);
  // before the door: boards, rails, a red frame with a board over it
  s.box([SILL.x0, SILL.y - .16, SILL.z0], [SILL.x1, SILL.y, SILL.z1], PLANK, { bevel: .01 }); for (const [ax, az, bx, bz] of sides) { for (const up of [.6, 1.15]) s.tube([[ax, SILL.y + up, az], [bx, SILL.y + up, bz]], .04, RED, 6, true); for (const k of [0, .5, 1]) s.tube([[ax + (bx - ax) * k, SILL.y - .1, az + (bz - az) * k], [ax + (bx - ax) * k, SILL.y + 1.15, az + (bz - az) * k]], .04, RED, 6); }
  const f = DOOR.face; for (const a of [DOOR.a0, DOOR.a1]) s.box([x(a) - .16, SILL.y, f - .2], [x(a) + .16, SILL.y + DOOR.high + .3, f + .1], RED, { bevel: .02 }); s.box([x(DOOR.a0) - .5, SILL.y + DOOR.high, f - .3], [x(DOOR.a1) + .5, SILL.y + DOOR.high + .4, f + .1], RED, { bevel: .02 });
  s.box([x(DOOR.a0) - .7, SILL.y + DOOR.high + .4, f - .34], [x(DOOR.a1) + .7, SILL.y + DOOR.high + .52, f + .1], GOLD); for (const a of [DOOR.a0 - .3, DOOR.a1 + .3]) { s.tube([[x(a), SILL.y + 2.5, f - .3], [x(a), SILL.y + 3, f - .3]], .16, { scan: 'plain', tint: [3.4, 1, .3], glow: .6 }, 12, true); s.lamp({ at: [x(a), SILL.y + 2.6, f - .7], colour: [1, .42, .2], power: 26, reach: 9, kind: 'lamp' }); }
  s.lamp({ at: [x(13.05), SILL.y + 2.9, f + 1.6], colour: WARM, power: 24, reach: 7, kind: 'lamp' });
  // on the roof: a plank out over the north parapet, beside the stair's head, with two lanterns: the way out
  const R = FLOORS[ROOF], P = PLANK_AT; s.box([P - .6, R + .95, -158.2], [P + .6, R + 1.02, -154.6], PLANK, { bevel: .01 }); for (const e of [P - .68, P + .68]) { s.tube([[e, R, -155.8], [e, R + 2.4, -155.8]], .05, RED, 6, true); s.tube([[e, R + 1.9, -155.8], [e, R + 2.3, -155.8]], .15, { scan: 'plain', tint: [3.4, 1, .3], glow: .6 }, 12, true); } for (let k = 0; k < 4; k++) s.box([P - .6, R + .72 - k * .24, -154.6 + k * .32], [P + .6, R + .78 - k * .24, -154.26 + k * .32], PLANK); s.lamp({ at: [P, R + 2.6, -155], colour: [1, .5, .24], power: 34, reach: 11, kind: 'lamp' });
}
/** the plank and its steps, on the roof. A tank house of the city's stands west of it */
export const plank = (): Solid[] => { const R = FLOORS[ROOF]; return [{ tone: 'floor', x: PLANK_AT, y: R + .97, z: -156.4, hx: .6, hy: .05, hz: 1.8 }, ...[0, 1, 2, 3].map((k): Solid => ({ tone: 'floor', x: PLANK_AT, y: R + (.78 - k * .24) / 2, z: -154.43 + k * .32, hx: .6, hy: (.78 - k * .24) / 2, hz: .17 }))]; };
