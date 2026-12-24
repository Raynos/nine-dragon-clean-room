// The bridge out of the round tower with its rails and lantern arches, the platform at its end, and the frame that the cage hangs in, 86 m up to the Lantern Terrace with lanterns all the way. (The cage is ride.ts.)
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { GOLD, RED, WARM } from '../quarter';
import { fenceSolid, fenceTo } from '../tower-rail';
import { ARCHES, BRIDGE, CAGE, FOOT, GAP, GATE, HIGH, LOW, over, RAILS, SILL, TOP, Y } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.3, .42, .38], wet: .7, grime: .7 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.8, .64, .46], wet: .5, grime: .6 }, PLATE: Paint = { scan: 'metal-sheet', tint: [.6, .56, .5], metal: .5, wet: .6, grime: .8 };
/** the bridge's rails are painted like the gallery it starts from */ const PALE = [.9, .84, .7] as const, W = CAGE.half + .45, { x: X, z: Z } = FOOT;
const pairs = RAILS.flatMap((line) => line.slice(1).map((b, i) => [over(...line[i]!), over(...b)] as const));
/** round the foot of the shaft, open where its gate is: whoever comes from the rail behind it walked against the cage's wall, and the arrow with him */ const PEN = ([[X - GATE, -W], [X + W + .1, -W], [X + W + .1, W], [X - GATE, W]] as const).map(([x, z]) => [x, Z + z] as const), PENS = PEN.slice(1).map((c, i) => [PEN[i]!, c] as const);
/** the boards at the top: their two sides, from the cage to the paving */ const SIDES = [GAP[0] + .08, GAP[1] - .08] as const;

/** an arch of iron over the bridge, with a string of lanterns under it and beans that climb up its posts */
function arch(b: Block, i: number): void {
  const s = b.walls, h = BRIDGE.half - .1; s.tube([[0, 0, -h], [0, 2.6, -h], [0, 3.35, -h * .72], [0, 3.72, 0], [0, 3.35, h * .72], [0, 2.6, h], [0, 0, h]], .05, IRON, 7, true); s.tube([[0, 2.6, -h], [0, 2.95, 0], [0, 2.6, h]], .02, IRON, 5); for (const e of [-1, 1]) s.box([-.12, 0, e * h - .12], [.12, .16, e * h + .12], IRON, { bevel: .02 });
  lanterns(s, [0, 3.3, -h * .8], [0, 3.3, h * .8], { seed: 610 + i, count: 4 }); s.lamp({ at: [0, 2.7, 0], colour: WARM, power: 30, reach: 11, kind: 'lamp' });
  for (const e of [-1, 1]) b.at([0, 0, e * h], e > 0 ? 180 : 0, () => { b.draw('climber', [0, 2.7, .04], 0, { seed: 620 + i * 2 + (e > 0 ? 1 : 0), wide: 1.1, high: 1.9 }); });
}
export function own(b: Block): void {
  const s = b.walls;
  // the sill over the crack between the tower's wall and the bridge
  b.at([BRIDGE.x, Y, BRIDGE.z], BRIDGE.turn, () => {
    // planks over the whole deck, between the rails
    for (let i = 0, x = -21.3; x < BRIDGE.to - .05; i++, x += .492) { const k = ((i * 7) % 5) * .05; s.box([x + .008, -.03, -BRIDGE.half + .1], [Math.min(BRIDGE.to, x + .484), .022 + (i % 3) * .003, BRIDGE.half - .1], { ...BOARDS, tint: [.74 + k, .6 + k * .8, .44 + k * .6] }, { bevel: .006 }); }
    s.box([BRIDGE.from, -.06, -BRIDGE.half], [-21.3, .03, BRIDGE.half], PLATE, { bevel: .02 }); for (let i = 0; i < 9; i++) for (const x of [BRIDGE.from + .12, -21.42]) s.box([x - .03, .03, -2.2 + i * .55 - .03], [x + .03, .042, -2.2 + i * .55 + .03], IRON); for (const [i, x] of ARCHES.entries()) b.at([x, 0, 0], 0, () => arch(b, i));
  });
  for (const [a, c] of pairs) fenceTo(s, a, c, Y, PALE); for (const [a, c] of PENS) fenceTo(s, a, c, Y, [.95, .22, .14]);
  frame(b); landing(b);
}
/** what the cage hangs from and runs on: two posts at the outer end of the boards, arms out over the shaft, and ropes down to the platform with lanterns between them */
function frame(b: Block): void {
  const s = b.walls, top = HIGH + CAGE.cable + .5, px = SILL.x0 + .22;
  for (const e of [-W, W]) {
    s.box([px - .16, HIGH - 1.2, Z + e - .16], [px + .16, top + .2, Z + e + .16], RED, { bevel: .03 }); s.box([X - .6, top - .1, Z + e - .13], [px + .1, top + .16, Z + e + .13], RED, { bevel: .03 }); s.tube([[px, HIGH + 2.7, Z + e], [X + .7, top - .1, Z + e]], .07, IRON, 6);
    // held back to the terrace by a long tie, and carried by a strut that stands in the rock under it
    s.tube([[px, top + .1, Z + e], [SILL.x1 + .2, HIGH + .3, Z + (e > 0 ? GAP[1] - Z : GAP[0] - Z)]], .035, IRON, 5); s.tube([[px, HIGH - .9, Z + e * .7], [SILL.x1 - 1.4, HIGH - 11, Z + e * .5]], .13, IRON, 7, true); s.tube([[px + 5, HIGH - .3, Z + e * .6], [SILL.x1 - 1.4, HIGH - 11, Z + e * .5]], .08, IRON, 6);
    s.tube([[X, Y, Z + e], [X, top, Z + e]], .035, IRON, 5);
  }
  s.box([X - .16, top - .12, Z - W - .3], [X + .16, top + .18, Z + W + .3], RED, { bevel: .03 }); s.tube([[X - .1, top - .5, Z], [X + .1, top - .5, Z]], .36, IRON, 16, true); s.tube([[X + .3, Y, Z - W], [X + .3, top - .5, Z - W]], .025, IRON, 4);
  // rungs between the ropes, each with its lanterns: a ladder of light from the bridge to the terrace, on the side away from the doors
  for (let y = LOW + 7, i = 0; y < HIGH - 4; y += 8.6, i++) { for (const e of [-W, W]) s.tube([[X, y, Z + e], [X + W + .1, y, Z + e]], .03, IRON, 5); s.tube([[X + W + .1, y, Z - W], [X + W + .1, y, Z + W]], .03, IRON, 5); lanterns(s, [X + W + .1, y - .05, Z - W], [X + W + .1, y - .05, Z + W], { seed: 640 + i, count: 3 }); if (i % 2) s.lamp({ at: [X + W + .5, y - .7, Z], colour: WARM, power: 20, reach: 10, kind: 'lamp' }); }
  // below: two posts and a beam before the cage, with the board that says where it goes
  for (const e of [-W, W]) { s.box([X - GATE - .16, Y, Z + e - .16], [X - GATE + .16, Y + 3.7, Z + e + .16], RED, { bevel: .03 }); s.box([X - GATE - .24, Y, Z + e - .24], [X - GATE + .24, Y + .5, Z + e + .24], GOLD, { bevel: .03 }); }
  s.box([X - GATE - .13, Y + 3.5, Z - W - .4], [X - GATE + .13, Y + 3.75, Z + W + .4], RED, { bevel: .03 }); lanterns(s, [X - GATE - .2, Y + 3.4, Z - W], [X - GATE - .2, Y + 3.4, Z + W], { seed: 633, count: 4 }); s.lamp({ at: [X - GATE - .6, Y + 3, Z], colour: WARM, power: 28, reach: 9, kind: 'lamp' });
  s.at([X - GATE - .16, 0, Z], -90, () => { b.draw('board', [0, Y + 3.05, 0], 0, { seed: 634, wide: 2.8, high: .7, sign: 'dragon-gate', open: true }); });
}
/** the boards from the cage to the terrace, a rail on both sides, and the board over their end */
function landing(b: Block): void {
  const s = b.walls, n = 28; for (let i = 0; i < n; i++) { const a = SILL.x0 + (SILL.x1 - SILL.x0) * i / n, c = SILL.x0 + (SILL.x1 - SILL.x0) * (i + 1) / n; s.box([a + .012, TOP - .1, GAP[0]], [c - .012, TOP + .015, GAP[1]], { ...BOARDS, tint: [.8 + (i * 7 % 5) * .05, .64 + (i * 7 % 5) * .04, .46 + (i * 7 % 5) * .03] }, { bevel: .008 }); }
  for (const z of [GAP[0] + .3, GAP[1] - .3]) s.box([SILL.x0, TOP - .42, z - .1], [SILL.x1 + .3, TOP - .1, z + .1], IRON, { bevel: .02 });
  for (const z of SIDES) fenceTo(s, [SILL.x0, z], [SILL.x1, z], TOP, [.95, .22, .14]);
  for (const x of [SILL.x1 - 1.2, SILL.x1 - 6.2]) { for (const z of SIDES) s.tube([[x, TOP + 1.05, z], [x, TOP + 2.9, z]], .035, RED, 6, true); lanterns(s, [x, TOP + 2.9, SIDES[0]], [x, TOP + 2.9, SIDES[1]], { seed: 660 + Math.round(-x), count: 3 }); s.lamp({ at: [x, TOP + 2.3, Z], colour: WARM, power: 26, reach: 9, kind: 'lamp' }); }
  s.at([SILL.x1 - 1.16, 0, (GAP[0] + GAP[1]) / 2], 90, () => { b.draw('board', [0, TOP + 2.95, 0], 0, { seed: 635, wide: 2.2, high: .62, sign: 'foundry', open: true }); });
}
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const sill = (): Solid => { const [x, z] = over((BRIDGE.from - 21.3) / 2, 0), t = BRIDGE.turn * Math.PI / 180; return { tone: 'floor', x, y: Y - .18, z, hx: (-21.3 - BRIDGE.from) / 2, hy: .2, hz: BRIDGE.half, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
export const solids = (): Solid[] => [
  sill(), ...[...pairs, ...PENS].map(([a, c]) => fenceSolid(a, c, Y)), ...ARCHES.flatMap((x) => [-1, 1].map((e): Solid => { const [px, pz] = over(x, e * (BRIDGE.half - .1)); return box(px - .09, px + .09, Y, Y + 2.7, pz - .09, pz + .09); })),
  ...[-W, W].map((e) => box(X - GATE - .2, X - GATE + .2, Y, Y + 3.7, Z + e - .2, Z + e + .2)),
  box(SILL.x0, SILL.x1 + .3, TOP - .4, TOP, GAP[0], GAP[1], 'floor'), ...SIDES.map((z) => fenceSolid([SILL.x0, z], [SILL.x1, z], TOP)), ...[-W, W].map((e) => box(SILL.x0 + .06, SILL.x0 + .38, HIGH - 1.2, HIGH + 4.2, Z + e - .16, Z + e + .16)),
];
