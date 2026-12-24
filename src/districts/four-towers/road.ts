// Tower Road itself: the floor, the railing over the drop, clipped trees in boxes, benches, and the basin. Everything here is clean, straight and far apart.
import type { Block } from '../../look/kit/block';
import type { RGB } from '../../look/green/green';
import type { Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between, plain } from '../../look/things/make';
import { A, BASIN, BENCHES, BRIDGE, C, COURT, D, DOOR, EDGE, HEDGED, RAFT, ROAD, STAIR, STAIR_B, STEPS, TERRACE, TREE, TREES, Y, east, edge, kerb } from './plan';
import { TERRACE_RUNS } from './terrace';
import { ALABASTER, BAND, BRONZE, COVE, JADE, PALE, WALL, WARM, dense } from './stone';

/** Slabs 1.6 m long from the railing to the steps, a dark band along either side, and a fine line of bronze beside each */
export function paving(wet: Shape): void {
  const r = dice(191), y = Y + .018, ends = [...EDGE.map((q) => q[1]).filter((z) => z > ROAD.from && z < ROAD.to), ROAD.to];
  // (where the railing bends a slab ends too)
  const cuts: number[] = [ROAD.from]; for (const e of ends) { const a = cuts.at(-1)!, n = Math.max(1, Math.round((e - a) / 1.6)); for (let i = 1; i <= n; i++) cuts.push(a + (e - a) * i / n); }
  const flat = (x0: number, x1: number, z0: number, z1: number, X0: number, X1: number, by: typeof PALE, up = 0): void => wet.quad([x0, y + up, z1], [x1, y + up, z1], [X1, y + up, z0], [X0, y + up, z0], by, { uv: [[x0, -z1], [x1, -z1], [X1, -z0], [X0, -z0]] });
  for (let i = 0; i + 1 < cuts.length; i++) {
    const z0 = cuts[i]!, z1 = cuts[i + 1]!, a = kerb(z0), b = kerb(z1), e = east(z0), E = east(z1);
    // (x0 and x1 at the southern end of the slab, X0 and X1 at its northern one)
    flat(b - .2, b + 1.86, z0, z1, a - .2, a + 1.86, PALE); flat(b + 1.86, b + 2.16, z0, z1, a + 1.86, a + 2.16, BAND); flat(b + 2.16, b + 2.2, z0, z1, a + 2.16, a + 2.2, BRONZE);
    for (let k = 0; k < 2; k++) { const m = between(r, .93, 1.06), u = (q: number, e: number, t: number): number => q + 2.2 + (e - .34 - q - 2.2) * t; flat(u(b, E, k / 2), u(b, E, (k + 1) / 2), z0, z1, u(a, e, k / 2), u(a, e, (k + 1) / 2), { ...PALE, tint: [m, .96 * m, .88 * m] }); }
    flat(E - .34, E - .3, z0, z1, e - .34, e - .3, BRONZE); flat(E - .3, E, z0, z1, e - .3, e, BAND);
  }
  // (between the last band and the first step, and in the gaps up to the walls between the towers)
  const floor = (x0: number, x1: number, z0: number, z1: number): void => wet.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], PALE, { u0: ROAD.east, v0: 0 });
  floor(ROAD.east, STEPS[1][0], -209.4, COURT.z0); floor(STEPS[1][0], DOOR.x + .04, STAIR.from, STAIR_B.to); floor(STEPS[1][0], 136.4, -171, STAIR_B.from); floor(STEPS[1][0], 139, -212, -198);
  steps(wet, STAIR); steps(wet, STAIR_B); for (const t of [C, D]) at(wet, t, () => steps(wet, STAIR));
}
/** drawn as if at the first tower, and put to another one */
export const at = (s: Shape, t: { x: number; z: number; turn: number }, draw: () => void): void => s.at([t.x, 0, t.z], t.turn, () => s.at([-A.x, 0, -A.z], 0, draw));
/** the three steps and the platform before a lobby, with a line of light under each nosing */
function steps(wet: Shape, S: { from: number; to: number }): void {
  wet.quad([133.7, Y + .013, S.to], [STEPS[1][0], Y + .013, S.to], [STEPS[1][0], Y + .013, S.from], [133.7, Y + .013, S.from], PALE, { u0: 133.7, v0: 0 });
  for (const [i, [x, top]] of STEPS.entries()) { if (!i) continue; const next = STEPS[i + 1]?.[0] ?? 140.1, was = STEPS[i - 1]![1];
    wet.quad([x, top + .012, S.to], [next, top + .012, S.to], [next, top + .012, S.from], [x, top + .012, S.from], PALE, { u0: x, v0: 0 });
    wet.quad([x - .012, was, S.from], [x - .012, was, S.to], [x - .012, top + .012, S.to], [x - .012, top + .012, S.from], PALE); wet.quad([x - .016, top - .04, S.from], [x - .016, top - .04, S.to], [x - .016, top - .024, S.to], [x - .016, top - .024, S.from], COVE); }
  for (const [z, e] of [[S.from, -1], [S.to, 1]] as const) wet.box([134.86, Y - .1, Math.min(z, z + e * .16)], [139.4, RAFT + .2, Math.max(z, z + e * .16)], WALL, { skip: 'y', bevel: .02 });
}

/** one straight run of the railing, along +x: piers of pale stone, and bronze between them, three rings to a bay */
function railing(s: Shape, long: number, first: boolean, last = true): void {
  const n = Math.max(1, Math.round(long / 3.1)), w = long / n;
  for (let i = first ? 0 : 1; i <= (last ? n : n - 1); i++) { s.box([i * w - .19, 0, -.19], [i * w + .19, 1.02, .19], WALL, { skip: 'y', bevel: .015 }); s.box([i * w - .24, 1.02, -.24], [i * w + .24, 1.12, .24], WALL, { bevel: .02 }); }
  for (let i = 0; i < n; i++) { const a = i * w + .19, b = (i + 1) * w - .19, m = (a + b) / 2;
    s.box([a, 0, -.13], [b, .2, .13], WALL, { skip: 'yxX', bevel: .015 }); s.box([a, .98, -.07], [b, 1.05, .07], BRONZE, { skip: 'xX', bevel: .012 }); s.box([a, .24, -.02], [b, .28, .02], BRONZE, { skip: 'xX' });
    for (const k of [-1, 0, 1]) s.tube(Array.from({ length: 21 }, (_, j): V3 => { const t = j / 20 * Math.PI * 2; return [m + k * .78 + Math.cos(t) * .345, .63 + Math.sin(t) * .345, 0]; }), .014, BRONZE, 4);
    for (const k of [-1.17, -.39, .39, 1.17]) s.box([m + k - .012, .28, -.012], [m + k + .012, .98, .012], BRONZE, { skip: 'yY' }); }
}
/** along the drop, and across the road where it ends; `hedge`: there it is a wall with a hedge on it */
export interface Rail { at: V3; turn: number; long: number; hedge: boolean; /** a pier of its own where it begins */ first: boolean }
export const railRuns = (): Rail[] => {
  const line = [[east(ROAD.from) + 1.2, ROAD.from] as const, ...EDGE], [h0, h1] = TERRACE.hole, runs: Rail[] = [];
  const to = (x0: number, z0: number, x1: number, z1: number, first: boolean, hedge = false): void => { runs.push({ at: [x0, Y, z0], turn: Math.atan2(-(z1 - z0), x1 - x0) * 180 / Math.PI, long: Math.hypot(x1 - x0, z1 - z0), hedge, first }); };
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = line[i]!, [c, d] = line[i + 1]!, x = (z: number): number => a + (c - a) * (z - b) / (d - b), first = !i || !!runs.at(-1)?.hedge;
    // (open where the terrace's threshold comes in)
    if (b < h0 && d > h1) { to(a, b, x(h0), h0, first); to(x(h1), h1, c, d, true); } else if (a === HEDGED.x && c === a) { to(a, b, a, BRIDGE.z0, first, true); to(a, BRIDGE.z1, a, d, first, true); } else to(a, b, c, d, first);
  }
  return runs;
};
export function rails(s: Shape): void {
  for (const { at, turn, long, hedge, first } of railRuns()) s.at(at, turn, () => (hedge ? hedged(s, long) : railing(s, long, first)));
  for (const [i, { at, turn, long }] of TERRACE_RUNS.entries()) s.at(at, turn, () => /* (at the threshold its posts with light stand in for piers, and the road's own at the other end) */ railing(s, long, i === 0 || i === 3, ![1, 2, 5, 6].includes(i)));
}
/** the wall under the hedge, with a line of light at its foot */
function hedged(s: Shape, long: number): void { s.box([-.2, 0, -.3], [long + .2, 1, .3], WALL, { skip: 'y', bevel: .02 }); s.box([-.2, .06, -.31], [long + .2, .1, .31], BRONZE, { skip: 'yY' }); }

const /** what one sees between a crown's leaves */ CORE = plain([.05, .1, .035], { wet: 0, grime: .3 }), DARK = plain([.012, .03, .012], { wet: 0, grime: .2 }), LEAF: readonly RGB[] = [[.27, .46, .3], [.23, .42, .29], [.31, .49, .3]], BARK: RGB = [.24, .18, .13];
/** a crown cut to a cube with soft edges, on a straight clean trunk */
function tree(b: Block, x: number, z: number, seed: number): void {
  const s = b.walls, g = b.leaves, r = dice(seed * 71 + 3), h = TREE.half, foot = Y + .58, low = Y + 1.95, H = .66, top = low + H * 2, tint = LEAF[seed % 3]!;
  s.box([x - h, Y, z - h], [x + h, Y + .6, z + h], WALL, { skip: 'y', bevel: .03 }); s.box([x - h - .01, Y + .06, z - h - .01], [x + h + .01, Y + .1, z + h + .01], BRONZE, { skip: 'yY' }); s.box([x - h + .09, Y + .6, z - h + .09], [x + h - .09, Y + .604, z + h - .09], DARK, { skip: 'yxXzZ' });
  g.stem([[x, foot, z], [x + .01, foot + .7, z], [x, low + .3, z]], .045, BARK, { sides: 7 }); s.box([x - H + .13, low + .12, z - H + .13], [x + H - .13, top - .12, z + H - .13], CORE, { bevel: .12 });
  const leaf = (at: V3, N: V3, long: number, open: number): void => { const k = between(r, .74, 1.25); g.leaf({ at, long: long * between(r, .75, 1.2), kind: 'small', near: 0, yaw: Math.atan2(N[2], N[0]) + between(r, -.9, .9), /* on an upright face they hang down along it: one that stood out from it would only show its edge */ rise: Math.abs(N[1]) < .5 ? between(r, -1.35, -.7) : N[1] * .8 + between(r, -.3, .6), droop: between(r, .1, Math.abs(N[1]) < .5 ? .4 : .7), roll: between(r, -.6, .6), fold: .25, tint: [tint[0] * k, tint[1] * k, tint[2] * k], open, sway: .1, beat: r(), out: N, round: .7 }); };
  for (let i = 0; i < 1550; i++) {
    const f = i % 6, a = between(r, -1, 1), c = between(r, -1, 1), soft = (v: number): number => v * (1 - .06 * Math.max(0, Math.abs(a) + Math.abs(c) - 1.2)), e = f % 2 ? 1 : -1, q = H + between(r, -.05, .025);
    const [px, py, pz]: V3 = f < 2 ? [e * soft(q), a * H, c * H] : f < 4 ? [a * H, c * H, e * soft(q)] : [a * H, e * soft(q), c * H], N: V3 = f < 2 ? [e, .25, 0] : f < 4 ? [0, .25, e] : [0, e, 0];
    leaf([x + px, low + H + py, z + pz], N, .165, f === 4 ? .3 : .55 + .4 * (py + H) / (2 * H)); }
  // moss, and a lamp in it that lights the crown from below
  for (let i = 0; i < 150; i++) leaf([x + between(r, -h + .1, h - .1), Y + .6, z + between(r, -h + .1, h - .1)], [0, 1, 0], .07, .7);
}
/** a bench: one slab of stone on two bronze feet, a warm line under it */
function bench(s: Shape, x: number, z: number): void { s.box([x - .24, Y + .4, z - .95], [x + .24, Y + .5, z + .95], WALL, { bevel: .02 }); for (const e of [-1, 1]) s.box([x - .17, Y, z + e * .62 - .05], [x + .17, Y + .4, z + e * .62 + .05], BRONZE, { skip: 'yY' }); s.box([x - .03, Y + .385, z - .8], [x + .03, Y + .4, z + .8], COVE, { skip: 'Y' }); }
/** the basin's stone: its rim is a hand wide, and the water stands level with it (its sheet is drawn in water.ts) */
function basin(s: Shape): void {
  const { x0, x1, z0, z1, high } = BASIN, t = .15, y = Y + high;
  for (const [a, b, c, d] of [[x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1], [x0 + t, x1 - t, z0, z0 + t], [x0 + t, x1 - t, z1 - t, z1]] as const) s.box([a, Y, c], [b, y, d], WALL, { skip: 'y', bevel: .012 });
  s.box([x0 - .012, Y + .07, z0 - .012], [x1 + .012, Y + .11, z1 + .012], BRONZE, { skip: 'yY' }); s.quad([x0, y - .06, z1], [x1, y - .06, z1], [x1, y - .06, z0], [x0, y - .06, z0], JADE);
}
/** the one still water: it stands brim-full, and nothing moves it */
export function water(wet: Shape): void { const { x0, x1, z0, z1, high } = BASIN, y = Y + high - .008, t = .15; wet.quad([x0 + t, y, z1 - t], [x1 - t, y, z1 - t], [x1 - t, y, z0 + t], [x0 + t, y, z0 + t], { scan: 'plain', tint: [.5, .56, .6], metal: 1, wet: 1, grime: 0 }); }
export const treeAt = (z: number): number => edge(z) + TREE.out;
/** z of the light posts, each half-way between two trees that stand near each other, behind the bench there if there is one */ const POSTS = [-202.6, -167.9, -146.3, -139.6, -133.2, -114.7] as const;
export function furniture(b: Block): void {
  const s = b.walls; dense(b.leaves, s, 17, [HEDGED.x, HEDGED.from], [HEDGED.x, BRIDGE.z0 - .28], Y + 1, .27, .75); dense(b.leaves, s, 18, [HEDGED.x, BRIDGE.z1 + .28], [HEDGED.x, HEDGED.to], Y + 1, .27, .75);
  // where the bridge comes in the hedge ends at two posts with light in them
  for (const z of [BRIDGE.z0 - .02, BRIDGE.z1 + .02]) { s.box([HEDGED.x - .33, Y, z - .27], [HEDGED.x + .33, Y + 1.9, z + .27], WALL, { skip: 'y', bevel: .02 }); s.box([HEDGED.x - .22, Y + 1.9, z - .17], [HEDGED.x + .22, Y + 2.35, z + .17], { ...ALABASTER, glow: .12 }, { skip: 'yY' }); s.box([HEDGED.x - .34, Y + 2.35, z - .28], [HEDGED.x + .34, Y + 2.42, z + .28], BRONZE, { bevel: .015 }); } TREES.forEach((z, i) => tree(b, treeAt(z), z, i + 5)); for (const z of BENCHES) bench(s, treeAt(z) - .1, z); basin(s);
  // a low post with light in it between two trees at a time, which reaches the sides they turn to each other: one goes along the row and sees just these. (A lamp in the box, under the crown, left them black cubes)
  for (const z of POSTS) { const x = treeAt(z) - .5; s.box([x - .07, Y, z - .07], [x + .07, Y + .82, z + .07], BRONZE, { skip: 'yY', bevel: .012 }); s.box([x - .055, Y + .82, z - .055], [x + .055, Y + 1.02, z + .055], { ...ALABASTER, glow: .16 }, { skip: 'yY' }); s.box([x - .08, Y + 1.02, z - .08], [x + .08, Y + 1.05, z + .08], BRONZE); s.lamp({ at: [x + .4, Y + 1.35, z], colour: WARM, power: 30, reach: 6.5, kind: 'lamp' }); }
}
