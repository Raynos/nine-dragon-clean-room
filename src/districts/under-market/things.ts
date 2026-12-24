// What only the market's underside has: a wall of bowls, troughs full of foam, a tin chute that winds down round a pillar, towers of steamers, the cooks' aprons on a line, the wheels' brackets and ropes, and the light that falls through the cracks
// of the ceiling. What moves on the ropes and in the chute is in rope.ts.
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dyed, plain, turned, type RGB } from '../../look/things/make';
import { BRIDGE, CHUTE, COURT, LOOPS, ROPE, SHELF, STEAMERS, TROUGHS, Y } from './where';

const TIN: Paint = { scan: 'metal-flaking', tint: [1.1, 1.15, 1.2], wet: .5, grime: .35 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.9, 1.25, .9], wet: .35, grime: .4 }, PLANK: Paint = { scan: 'wood-planks', tint: [1, .82, .6], wet: .3, grime: .4 }, IRON = plain([.12, .12, .12], { metal: 1, wet: .3 }), HEMP = dyed([.42, .33, .2]), CANE: Paint = { scan: 'wood-planks', tint: [1.35, 1.1, .62], wet: .05, grime: .25 };
const CHINA: readonly RGB[] = [[1.05, 1.07, 1.08], [.92, 1.04, 1], [.6, .76, 1.02], [1.08, 1.02, .92]], WHITE = dyed([1.05, 1.03, .96]);
const dice = (a: number, b: number): number => { const v = Math.sin(a * 91.7 + b * 251.3) * 43758.5453; return v - Math.floor(v); };

/** bowls in each other: a ribbed pile with an open one on top */
export function pile(s: Shape, x: number, y: number, z: number, many: number, n: number, sides = 8): void {
  const line: [number, number][] = [[.045, 0]]; for (let i = 0; i < many; i++) line.push([.092, .05 + i * .03], [.078, .056 + i * .03]); const top = .05 + (many - 1) * .03; line.push([.086, top + .012], [.04, top - .03], [0, top - .035]); turned(s, [x, y, z], line, plain(CHINA[Math.floor(dice(n, 5) * CHINA.length)]!, { wet: .35, glow: .03 }), sides);
}
/** boards from the floor to 2.7 m, and on each of them bowls, with a gap where somebody has just taken some */
function shelf(s: Shape): void {
  const { x, z0, z1 } = SHELF, up = [.12, .78, 1.44, 2.1]; for (let i = 0; i <= 5; i++) { const z = z0 + (z1 - z0) * i / 5; for (const e of [-.22, .22]) s.box([x + e - .03, Y, z - .03], [x + e + .03, Y + 2.72, z + .03], WOOD, { bevel: .006 }); }
  for (const [k, y] of [...up, 2.7].entries()) { s.box([x - .27, Y + y - .04, z0 - .06], [x + .27, Y + y, z1 + .06], PLANK, { bevel: .008 }); if (k > 3) continue; for (let i = 0, z = z0 + .18; z < z1 - .15; i++, z += .235) if (dice(i, k) > .12 && Math.abs((z - z0) / (z1 - z0) * 5 % 1 - .5) < .44) pile(s, x + .1 + .05 * dice(i, k + 9), Y + y, z, 5 + Math.floor(dice(i, k + 3) * 11), i * 7 + k, 7); }
  for (const z of [z0 + 2.4, (z0 + z1) / 2, z1 - 2.4]) { s.tube([[x + .1, Y + 2.95, z], [x + .62, Y + 3.05, z]], .02, IRON, 5); s.box([x + .56, Y + 2.88, z - .07], [x + .7, Y + 3, z + .07], plain([1, .8, .5], { glow: .7 }), { bevel: .02 }); s.lamp({ at: [x + .85, Y + 2.7, z], colour: [1, .82, .58], power: 38, reach: 8, kind: 'lamp' }); }
}
/** a long trough on legs: grey water, foam, and piles beside it on its edge */
function trough(s: Shape, x: number, z0: number, z1: number, n: number): void {
  for (const e of [-1, 1]) { s.box([x + e * .55 - .04, Y + .42, z0], [x + e * .55 + .04, Y + .88, z1], PLANK, { bevel: .01 }); s.box([x + e * .55 - .06, Y + .82, z0 - .02], [x + e * .55 + .06, Y + .88, z1 + .02], TIN, { bevel: .008 }); } for (const z of [z0, z1]) s.box([x - .55, Y + .42, z - .04], [x + .55, Y + .88, z + .04], PLANK, { bevel: .01 });
  s.box([x - .52, Y + .4, z0], [x + .52, Y + .46, z1], PLANK); s.quad([x - .5, Y + .74, z1], [x + .5, Y + .74, z1], [x + .5, Y + .74, z0], [x - .5, Y + .74, z0], plain([.36, .42, .42], { wet: 1 }));
  for (let z = z0 + .4; z < z1; z += 1.45) for (const e of [-.42, .42]) s.box([x + e - .05, Y, z - .05], [x + e + .05, Y + .44, z + .05], WOOD, { bevel: .01 }); s.tube([[x + .62, Y + .62, z0], [x + .62, Y + .62, z1]], .03, IRON, 6);
  for (let i = 0; i < 26; i++) { const r = .08 + .13 * dice(n, i), a = x - .36 + .72 * dice(n + 1, i), z = z0 + .25 + (z1 - z0 - .5) * dice(n + 2, i); turned(s, [a, Y + .72, z], [[r, 0], [r * .92, r * .4], [r * .55, r * .78], [0, r * .9]], plain([.84, .88, .9], { wet: .9 }), 7); if (i < 7) turned(s, [a, Y + .7, z + .14], [[.05, 0], [.1, .08], [.085, .085], [.03, .02]], plain(CHINA[i % 4]!, { wet: 1 }), 8); }
  s.lamp({ at: [x, Y + 2.8, (z0 + z1) / 2], colour: [.86, .95, 1], power: 20, reach: 7, kind: 'lamp' }); s.tube([[x, Y + 3, z0 + .6], [x, Y + 3, z1 - .6]], .035, plain([.8, .95, 1], { glow: .8 }), 6); for (const z of [z0 + .6, z1 - .6]) s.tube([[x, Y + 3, z], [x, Y + 15, z]], .008, IRON, 3);
}
/** where the chute runs, `k` from 0 at the ceiling to 1 over the trough, at so far from the pillar: its last quarter comes round from the east */
export const inChute = (k: number, r: number): V3 => { const a = (1 - k) * CHUTE.turns * Math.PI * 2; return [CHUTE.x + Math.sin(a) * r, CHUTE.top + (CHUTE.foot - CHUTE.top) * k, CHUTE.z + Math.cos(a) * r]; };
function chute(s: Shape): void {
  const N = 84, [a, b] = CHUTE.r, up = (v: V3, y: number): V3 => [v[0], v[1] + y, v[2]], both = (p: V3, q: V3, r: V3, t: V3): void => { s.quad(p, q, r, t, TIN); s.quad(t, r, q, p, TIN); };
  for (let i = 0; i < N; i++) { const p = inChute(i / N, a), q = inChute(i / N, b), r = inChute((i + 1) / N, b), t = inChute((i + 1) / N, a); both(p, q, r, t); both(q, up(q, .24), up(r, .24), r); both(up(p, .12), p, t, up(t, .12)); if (i % 7 === 3) { const c = inChute(i / N, 1.34); s.tube([up(c, -.5), up(q, -.02)], .03, IRON, 5); s.tube([up(c, -.02), up(q, -.02)], .025, IRON, 5); } }
  const [x, y, z] = inChute(0, (a + b) / 2); s.box([x - .5, y - .1, z - .5], [x + .5, 195, z + .5], TIN, { bevel: .03 }); s.lamp({ at: [CHUTE.x - 3, Y + 7, CHUTE.z], colour: [1, .74, .46], power: 40, reach: 11, kind: 'lamp' });
}
/** steamers of cane in each other, the lid on top */
function steamers(s: Shape): void { s.lamp({ at: [-14, Y + 3.6, 93.8], colour: [1, .78, .5], power: 26, reach: 8, kind: 'lamp' }); for (const [k, [x, z, many]] of STEAMERS.entries()) { const r = .27 + .05 * dice(k, 2), line: [number, number][] = []; for (let i = 0; i < many; i++) line.push([r, i * .15], [r, i * .15 + .11], [r - .025, i * .15 + .115], [r - .025, i * .15 + .145]); const top = many * .15; line.push([r + .01, top], [r * .8, top + .07], [r * .3, top + .1], [.03, top + .1], [.03, top + .15], [0, top + .155]); turned(s, [x, Y + .02, z], line, CANE, 14); } }
/** an apron on the line, with its two strings */
function apron(s: Shape, x: number, y: number, z: number, n: number): void {
  const w = .3 + .06 * dice(n, 1), h = .84 + .12 * dice(n, 2), sway = .05 * (dice(n, 3) - .5), paint = n % 4 === 1 ? dyed([.32, .4, .52]) : WHITE, p: V3[] = [[x - w * .5, y, z], [x + w * .5, y, z], [x + w, y - h * .36, z + sway], [x + w * .94, y - h, z + sway * 2], [x - w * .94, y - h, z + sway * 2], [x - w, y - h * .36, z + sway]];
  const both = (a: V3, b: V3, c: V3, d: V3): void => { s.quad(a, b, c, d, paint); s.quad(d, c, b, a, paint); }; both(p[5]!, p[2]!, p[1]!, p[0]!); both(p[4]!, p[3]!, p[2]!, p[5]!); for (const e of [-1, 1]) s.tube([[x + e * w, y - h * .36, z + sway], [x + e * (w + .04), y - h * .8, z + sway + .02]], .008, paint, 3);
}
/** the cooks' corner: aprons over the benches, and tall hats on the pillar's pegs */
function cooks(s: Shape): void {
  const a: V3 = [2.05, Y + 3.5, 84.9], b: V3 = [10.3, Y + 3.5, 85.7], at = (k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] - .5 * Math.sin(Math.PI * k), a[2] + (b[2] - a[2]) * k]; s.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), .01, HEMP, 4); for (let i = 0; i < 8; i++) { const [x, y, z] = at(.1 + i * .115); apron(s, x, y, z, i); }
  for (const [x, z] of [[4, 83.6], [8.4, 87.6]] as const) { s.tube([[x, Y + 3.1, z], [x, Y + 4.4, z]], .008, IRON, 3); s.box([x - .06, Y + 2.96, z - .06], [x + .06, Y + 3.1, z + .06], plain([1, .8, .5], { glow: .8 }), { bevel: .02 }); s.lamp({ at: [x, Y + 2.8, z], colour: [1, .78, .5], power: 30, reach: 8, kind: 'lamp' }); }
  for (let i = 0; i < 4; i++) { const z = 83.4 + i * .42, y = Y + 1.72; s.tube([[2, y, z], [2.16, y + .03, z]], .014, WOOD, 5); turned(s, [2.17, y - .16, z], [[.1, 0], [.1, .12], [.13, .2], [.12, .27], [.05, .31], [0, .31]], WHITE, 10); }
}
/** What holds an endless rope, and its two strands. (Drawn only: nothing in the light well stops whoever falls past.) */
function ropes(s: Shape): void {
  for (const { x, z, along } of LOOPS) { const dx = along === 'x' ? 1 : 0, dz = 1 - dx, wall: V3 = along === 'z' ? [-9.1, 0, z] : [x, 0, 103.9];
    for (const e of [-1, 1]) s.tube([[x + e * dx * ROPE.r, ROPE.low, z + e * dz * ROPE.r], [x + e * dx * ROPE.r, ROPE.high, z + e * dz * ROPE.r]], .022, HEMP, 5);
    for (const y of [ROPE.low, ROPE.high]) for (const e of [-.32, .32]) { s.tube([[wall[0] + e * dx, y, wall[2] + e * dz], [x + (x - wall[0]) * .12 * dz + e * dx, y, z + (z - wall[2]) * .12 * dx + e * dz]], .05, IRON, 6); s.tube([[wall[0] + e * dx, y - 1, wall[2] + e * dz], [x + e * dx, y - .04, z + e * dz]], .035, IRON, 5); }
    s.lamp({ at: [x + (dz ? 1.4 : 0), ROPE.low + 2.2, z + (dx ? 1.4 : 0)], colour: [1, .8, .54], power: 34, reach: 10, kind: 'lamp' }); s.lamp({ at: [x + (dz ? 1.6 : 0), ROPE.low + 10, z + (dx ? 1.6 : 0)], colour: [1, .7, .4], power: 40, reach: 12, kind: 'lamp' });
  }
  // the hatches they go through, with the light of the kitchens in them
  for (const { x, z, along } of LOOPS) { const [a, c] = along === 'x' ? [1.75, .75] : [.75, 1.75], y = COURT.top; s.box([x - a, y - .06, z - c], [x + a, y - .02, z + c], plain([1, .78, .46], { glow: .9 })); for (const e of [-1, 1]) { s.box([x - a - .16, y - .34, z + e * c - .08], [x + a + .16, y, z + e * c + .08], WOOD, { bevel: .02 }); s.box([x + e * a - .08, y - .34, z - c], [x + e * a + .08, y, z + c], WOOD, { bevel: .02 }); } s.lamp({ at: [x, y - 3, z], colour: [1, .76, .44], power: 60, reach: 14, kind: 'lamp' }); }
  // the loader's table, with what goes up next, and the board he pushes it out on
  s.box([-9.75, Y + 1.12, 116.8], [-7.36, Y + 1.17, 117.6], PLANK, { bevel: .008 }); for (const z of [116.95, 117.45]) s.tube([[-9.1, Y + .5, z], [-7.6, Y + 1.12, z]], .03, IRON, 5); pile(s, -9.45, Y + 1.17, 117.2, 7, 90); pile(s, -8.9, Y + 1.17, 117.3, 9, 91);
  s.box([-10.55, Y + .78, 120], [-9.55, Y + .84, 121.3], PLANK, { bevel: .01 }); for (const [a, c] of [[-10.45, 120.1], [-9.65, 120.1], [-10.45, 121.2], [-9.65, 121.2]] as const) s.box([a - .035, Y, c - .035], [a + .035, Y + .78, c + .035], WOOD); for (let i = 0; i < 15; i++) pile(s, -10.38 + (i % 4) * .24, Y + .84, 120.18 + Math.floor(i / 4) * .29, 6 + Math.floor(dice(i, 1) * 9), i + 50);
}
/** Lamplight of the storeys above through the cracks of the ceilings */
function cracks(s: Shape): void {
  const glow = plain([1, .66, .3], { glow: .85 }); for (const [x0, x1, z0, z1, n] of [[-7.6, 9.8, 85.4, 92.6, 1], [-7.6, 9.8, 95.6, 102.4, 2], [-23.8, -10, 85.4, 92.6, 3], [-23.8, -10, 105.4, 112.8, 4], [-23.8, -10, 115.4, 122.4, 5]] as const) {
    for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * (i + .5) / 9, a = z0 + (z1 - z0) * .5 * dice(n, i), b = a + (z1 - a) * (.35 + .65 * dice(n, i + 20)), w = .02 + .03 * dice(n, i + 40); s.box([x - w, 194.93, a], [x + w, 194.97, b], glow); }
    s.lamp({ at: [(x0 + x1) / 2, Y + 12.5, (z0 + z1) / 2], colour: [1, .72, .42], power: 60, reach: 16, kind: 'lamp' });
  }
  for (let i = 0; i < 11; i++) { const x = COURT.x0 + 1.4 + 1.72 * i, a = COURT.z0 + .6 + 9 * dice(6, i), b = a + 4 + (COURT.z1 - a - 5) * dice(6, i + 20), w = .025 + .035 * dice(6, i + 40); if (LOOPS.every((l) => Math.abs(l.x - x) > 2.2)) s.box([x - w, COURT.top - .05, a], [x + w, COURT.top - .01, b], glow); }
  // bulbs in the covered bridge, and one at each turn of the stair up to the Well's street
  const bulb = (x: number, y: number, z: number, power: number): void => { s.box([x - .05, y, z - .05], [x + .05, y + .12, z + .05], plain([1, .8, .5], { glow: .8 }), { bevel: .02 }); s.lamp({ at: [x, y - .25, z], colour: [1, .76, .48], power, reach: 7.5, kind: 'lamp' }); };
  for (const z of [52, 60, 68, 76]) bulb((BRIDGE.x0 + BRIDGE.x1) / 2, Y + 2.72, z, 18); for (const [y, x] of [[Y + 2.6, 12], [183.8 + 2.6, 12], [189.8 + 2.6, 12], [196 + 2.6, 12], [203.6 + 2.6, 12]] as const) bulb(x, y, 89, 18);
}
export function under(b: Block): void {
  const s = b.walls; shelf(s); for (const [i, [x, z0, z1]] of TROUGHS.entries()) trough(s, x, z0, z1, i * 5 + 3); chute(s); steamers(s); cooks(s); ropes(s); cracks(s);
}
