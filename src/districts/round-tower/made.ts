// What stands on the round tower's upper galleries: the rails at the drop, a lantern on an arm at every few steps, barred gates before the bridges that end in nothing, and the crown on the tower's wall that the
// plumb line hangs from (the line itself moves: plumb.ts).
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { rail, railSolids, RINGS, TOWER } from '../tower-rail';
import { live, liveSolids } from './rings';
import { GATE, GATES, LAMPS, on, PLUMB } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, RUST: Paint = { scan: 'metal-flaking', tint: [1, .5, .26], wet: .4, grime: .8 }, BRASS: Paint = { scan: 'metal-sheet', tint: [1.1, .74, .34], metal: .7, wet: .6, grime: .5 }, RAD = Math.PI / 180;
/** the rings that are ours: the first is the scrap yard's */ const OURS = [RINGS[100], RINGS[120], RINGS[142], RINGS[164]] as const;
/** Where the stair comes in at 142 m its landing has parted from the gallery by a hand's breadth: a plate of iron lies over the gap (x and z, from and to, and its top) */ const PLATE = { x0: -126.9, x1: -124.88, z0: 101.26, z1: 101.78, y: 142.015 } as const;
const v3 = ({ x, y, z }: { x: number; y: number; z: number }): V3 => [x, y, z];

/** An arm that leans in over the drop from a corner of the rail, with a lantern on it: eight panes in a frame of iron */
function lantern(s: Shape, colour: readonly [number, number, number], power: number): void {
  const pane: Paint = { scan: 'plain', tint: [...colour], glow: .62 };
  s.box([-.045, 0, -.045], [.045, 2.7, .045], IRON, { bevel: .01 }); s.tube([[0, 2.66, 0], [0, 2.9, -.28], [0, 2.86, -.8]], .026, IRON, 6, true); s.tube([[0, 1.9, 0], [0, 2.42, -.3], [0, 2.88, -.5]], .018, IRON, 5); s.tube([[0, 2.86, -.78], [0, 2.7, -.78]], .012, IRON, 4);
  turned(s, [0, 2.2, -.78], [[.05, 0], [.17, .05], [.2, .4], [.1, .46]], pane, 8); turned(s, [0, 2.6, -.78], [[.27, 0], [.2, .07], [.05, .14], [.03, .2]], IRON, 8); turned(s, [0, 2.14, -.78], [[0, 0], [.14, .02], [.19, .07]], BRASS, 8);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832; s.tube([[Math.sin(a) * .175, 2.24, -.78 + Math.cos(a) * .175], [Math.sin(a) * .21, 2.61, -.78 + Math.cos(a) * .21]], .011, IRON, 4); }
  s.lamp({ at: [0, 2.4, -.78], colour: [...colour], power, reach: 11, kind: 'lamp' });
}
/** Two leaves of bars in a frame, sheet iron below, a chain round their middle posts: whoever stands before it sees the bridge, and that nobody goes there */
function gate(s: Shape): void {
  const { half: h, high } = GATE; for (const x of [-h, h]) { s.box([x - .11, 0, -.11], [x + .11, high + .2, .11], IRON, { bevel: .02 }); turned(s, [x, high + .2, 0], [[.13, 0], [.16, .06], [.09, .14], [0, .3]], RUST, 8); } s.box([-h, high - .06, -.07], [h, high + .1, .07], IRON, { bevel: .02 });
  for (const e of [-1, 1]) {
    const x0 = e < 0 ? -h + .13 : .04, x1 = e < 0 ? -.04 : h - .13; for (const x of [x0, x1]) s.box([x - .035, .05, -.035], [x + .035, high - .1, .035], RUST); for (const y of [.08, 1.02, 2.3, high - .16]) s.box([x0, y - .035, -.028], [x1, y + .035, .028], RUST);
    s.box([x0, .08, -.012], [x1, 1.02, .012], RUST); s.tube([[x0, .14, -.03], [x1, .98, -.03]], .02, IRON, 4); s.tube([[x0, .98, -.03], [x1, .14, -.03]], .02, IRON, 4);
    const n = 13; for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; s.tube([[x, 1.02, 0], [x, high + (i % 2 ? .28 : .16), 0]], .014, IRON, 5, true); }
  }
  for (const [k, y] of [1.28, 1.42].entries()) s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = i / 12 * 6.2832; return [Math.sin(a) * .16, y + Math.sin(a * 2 + k) * .03, Math.cos(a) * .09]; }), .017, BRASS, 5); s.box([-.07, 1.08, -.15], [.07, 1.26, -.09], BRASS, { bevel: .015 });
}
/** three legs of iron from the outer wall to the point the line hangs from, each two rails with rungs between, and a ring where they meet */
function crown(s: Shape): void {
  const { x, z } = TOWER, { y, foot, wall } = PLUMB;
  for (const deg of [30, 150, 270]) {
    const a = deg * RAD, side = (q: number, e: number): V3 => { const r = foot + (1.1 - foot) * q, w = 1.3 - q * .95; return [x + Math.sin(a) * r + Math.cos(a) * w * e, wall + (y + .2 - wall) * q + Math.sin(q * Math.PI) * 2.2, z + Math.cos(a) * r - Math.sin(a) * w * e]; };
    for (const e of [-1, 1]) s.tube(Array.from({ length: 11 }, (_, i) => side(i / 10, e)), .16, IRON, 6, true); for (let i = 0; i < 14; i++) s.tube([side(i / 14, i % 2 ? 1 : -1), side((i + 1) / 14, i % 2 ? -1 : 1)], .06, IRON, 5);
    s.at([x + Math.sin(a) * foot, wall - .1, z + Math.cos(a) * foot], deg, () => s.box([-1.7, 0, -.6], [1.7, .35, .6], IRON, { bevel: .05 }));
  }
  s.tube(Array.from({ length: 17 }, (_, i): V3 => [x + Math.sin(i / 16 * 6.2832) * 1.15, y + .2, z + Math.cos(i / 16 * 6.2832) * 1.15]), .17, RUST, 7); for (const e of [0, 60, 120]) { const a = e * RAD; s.tube([[x - Math.sin(a) * 1.15, y + .2, z - Math.cos(a) * 1.15], [x + Math.sin(a) * 1.15, y + .2, z + Math.cos(a) * 1.15]], .08, IRON, 6); }
}
function plate(s: Shape): void {
  const { x0, x1, z0, z1, y } = PLATE; s.box([x0, y - .03, z0], [x1, y, z1], IRON, { bevel: .008 }); for (const z of [z0 + .06, z1 - .06]) for (let i = 0; i < 6; i++) { const x = x0 + .12 + (x1 - x0 - .24) * i / 5; turned(s, [x, y, z], [[.026, 0], [.02, .009], [0, .012]], RUST, 8); }
}
export function own(b: Block): void {
  const s = b.walls; for (const ring of OURS) rail(s, ring); plate(s);
  for (const { y, at, colour, power } of LAMPS) for (const deg of at) s.at(v3(on(deg, TOWER.rail / Math.cos(7.5 * RAD) + .1, y)), deg, () => lantern(s, colour, power));
  // (its board looks back at him, to the tower's middle)
  for (const [i, [y, deg]] of GATES.entries()) { s.at(v3(on(deg, GATE.r, y)), deg, () => gate(s)); s.at(v3(on(deg, GATE.r - .14, y)), deg + 180, () => { b.draw('board', [0, 2.42, 0], 0, { seed: 310 + i, wide: 2.6, high: .72, sign: i === 1 ? 'no-way' : 'bridge-closed', open: true }); }); } crown(s); live(b);
}
const turn = (deg: number) => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
export const solids = (): Solid[] => [
  ...liveSolids(), ...OURS.flatMap(railSolids), ...LAMPS.flatMap(({ y, at }) => at.map((deg): Solid => ({ tone: 'wall', ...on(deg, TOWER.rail / Math.cos(7.5 * RAD) + .1, y + 1.35), hx: .06, hy: 1.35, hz: .06, rot: turn(deg) }))),
  { tone: 'floor', x: (PLATE.x0 + PLATE.x1) / 2, y: PLATE.y - .04, z: (PLATE.z0 + PLATE.z1) / 2, hx: (PLATE.x1 - PLATE.x0) / 2, hy: .04, hz: (PLATE.z1 - PLATE.z0) / 2 },
  ...GATES.map(([y, deg]): Solid => ({ tone: 'wall', ...on(deg, GATE.r, y + GATE.high / 2), hx: GATE.half + .1, hy: GATE.high / 2 + .05, hz: .1, rot: turn(deg) })),
];
