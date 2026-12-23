// The ballroom tower: a lobby 9 m high behind glass, seven floors, a floor left open for a garden, seven more, and on top the round ballroom like a lantern of gold.
// Its faces are calm: every window like the next, and half of them dark, for nobody lives behind those.
import type { Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between } from '../../look/things/make';
import { A, COLUMN, COLUMNS, LOBBY, RAFT } from './plan';
import { ALABASTER, BRONZE, COVE, CRYSTAL, GLASS, GOLD, JADE, PALE, WALL, WARM } from './stone';

/** where a face of a square house stands: 0 west to the road, 1 south, 2 east, 3 north; `out` from the middle. +x runs along it, +z looks out of it */
const TURN = [-90, 0, 90, 180] as const;
export function face(s: Shape, side: 0 | 1 | 2 | 3, out: number, y: number, draw: () => void): void { const t = TURN[side] * Math.PI / 180; s.at([A.x + Math.sin(t) * out, y, A.z + Math.cos(t) * out], TURN[side], draw); }

/** a wall of windows: `half` its half width, `floors` storeys of `high` m; the glass lies .35 m deep between fins of pale stone */
function windows(s: Shape, half: number, floors: number, high: number, bays: number, seed: number): void {
  const r = dice(seed * 37 + 11), w = 2 * half / bays, top = floors * high;
  for (let i = 0; i <= bays; i++) { const x = -half + i * w, wide = i % bays ? .13 : .3; s.box([Math.max(-half, x - wide), 0, -.36], [Math.min(half, x + wide), top, .12], WALL, { skip: 'zyY' }); if (i % bays) s.box([x - .02, 0, .12], [x + .02, top, .17], BRONZE, { skip: 'zyY' }); }
  for (let f = 0; f <= floors; f++) s.box([-half, Math.max(0, f * high - .3), -.36], [half, Math.min(top, f * high + .22), .04], WALL, { skip: 'zxX' });
  for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) {
    // a home is two or three windows wide: what is lit is lit together
    const lit = Math.sin(seed * 7.3 + f * 3.7 + Math.floor((i + f) / 3) * 5.1) > .28, a = -half + i * w + .13, b = a + w - .26, y0 = f * high + .22, y1 = (f + 1) * high - .3, k = between(r, .8, 1.15);
    s.quad([a, y0, -.35], [b, y0, -.35], [b, y1, -.35], [a, y1, -.35], lit ? { scan: 'plain', tint: [k, .64 * k, .36 * k], glow: .035, wet: .8 } : GLASS);
    if (lit) { const c = a + (b - a) * between(r, .12, .3); s.quad([a, y0, -.3], [c, y0, -.3], [c, y1, -.3], [a, y1, -.3], { scan: 'plain', tint: [.5, .42, .32] }); }
    s.box([a, y0 + .92, -.3], [b, y0 + .97, -.24], BRONZE, { skip: 'zxX' });
  }
}
/** a vase as tall as a child with one bare branch in it, on a block of green stone */
function vase(s: Shape, x: number, z: number, seed: number): void {
  const r = dice(seed), y = .9; s.box([x - .3, 0, z - .3], [x + .3, y, z + .3], JADE, { skip: 'y', bevel: .015 });
  const ring: readonly (readonly [number, number])[] = [[.09, 0], [.2, .16], [.24, .36], [.18, .56], [.08, .7], [.1, .78]];
  for (let i = 1; i < ring.length; i++) { const [a, h] = ring[i - 1]!, [b, k] = ring[i]!; for (let j = 0; j < 12; j++) { const p = (q: number, t: number, up: number): V3 => [x + Math.sin(t) * q, y + up, z + Math.cos(t) * q], t0 = j / 12 * 6.2832, t1 = (j + 1) / 12 * 6.2832; s.quad(p(a, t0, h), p(a, t1, h), p(b, t1, k), p(b, t0, k), { scan: 'plain', tint: [.62, .68, .66], wet: 1, grime: .02 }); } }
  for (let i = 0; i < 4; i++) { const lean = between(r, -.5, .5), up = between(r, 1, 1.7); s.tube([[x, y + .74, z], [x + lean * .3, y + .74 + up * .5, z + .04], [x + lean, y + .74 + up, z + between(r, -.1, .15)]], .012, { scan: 'plain', tint: [.1, .06, .04] }, 5); }
}
/** rings of crystal, one under the other */
function chandelier(s: Shape, x: number, y: number, z: number): void {
  s.box([x - .01, y, z - .01], [x + .01, 9.1, z + .01], BRONZE, { skip: 'yY' });
  for (const [q, h] of [[.78, 0], [.58, -.5], [.36, -1]] as const) { s.tube(Array.from({ length: 25 }, (_, i): V3 => [x + Math.cos(i / 24 * 6.2832) * q, y + h, z + Math.sin(i / 24 * 6.2832) * q]), .02, GOLD, 5); for (let i = 0; i < 16; i++) { const t = i / 16 * 6.2832, a = x + Math.cos(t) * q, b = z + Math.sin(t) * q; s.box([a - .016, y + h - .34, b - .016], [a + .016, y + h - .02, b + .016], CRYSTAL, { skip: 'Y' }); } }
}
/** the lobby: 1.8 m of it can be seen into, and that is enough. Its back wall is green stone and lit alabaster by turns */
function lobby(s: Shape): void {
  const deep = LOBBY.x - LOBBY.back + .02, h = 9.4, bays: readonly (readonly [number, number])[] = [[-10.55, -4.85], [-2.75, 2.95], [5.05, 10.75]];
  s.quad([-13, .012, 0], [13, .012, 0], [13, .012, deep], [-13, .012, deep], { ...JADE, tint: [.05, .075, .068] }); s.quad([-13, 9.1, deep], [13, 9.1, deep], [13, 9.1, 0], [-13, 9.1, 0], COVE); s.quad([-13, 0, deep], [13, 0, deep], [13, h, deep], [-13, h, deep], WALL);
  bays.forEach(([a, b], n) => {
    const w = (b - a) / 6; for (let i = 0; i < 6; i++) { const x = a + i * w, bright = n === 1 ? i === 2 || i === 3 : i === 1 || i === 4; s.box([x + .04, .3, deep], [x + w - .04, 8.6, deep + (bright ? .03 : .06)], bright ? ALABASTER : JADE, { skip: 'zy' }); s.box([x - .02, .3, deep], [x + .02, 8.6, deep + .1], BRONZE, { skip: 'zy' }); }
    chandelier(s, (a + b) / 2, 6.9, deep / 2); s.lamp({ at: [(a + b) / 2, 5.6, .5], colour: WARM, power: 90, reach: 13, kind: 'room' });
    if (n !== 1) for (const e of [-1, 1]) vase(s, (a + b) / 2 + e * 1.4, deep * .55, n * 10 + e);
    // the front itself: posts and rails of bronze, 9 m of glass so clean that one doesn't see it
    for (let i = 0; i <= 4; i++) { const x = a + (b - a) * i / 4; if (n === 1 && (i === 2)) { s.box([x - .035, 3.1, -.05], [x + .035, 9.1, .06], BRONZE, { skip: 'yY' }); continue; } s.box([x - .035, 0, -.05], [x + .035, 9.1, .06], BRONZE, { skip: 'yY' }); }
    for (const y of [3.05, 6.1, 9.02]) s.box([a, y - .05, -.05], [b, y + .05, .07], BRONZE, { skip: 'xX' }); s.box([a, 0, -.05], [b, .22, .08], BRONZE, { skip: 'yxX' });
  });
  // the house's door: two leaves of bronze, each with a long handle, and its roof of bronze with light under it
  for (const e of [-1, 1]) { const m = .1 + e * .62; s.box([m - .58, .22, .02], [m + .58, 3, .09], { ...BRONZE, tint: [.3, .2, .1] }, { bevel: .012 }); for (let k = 0; k < 5; k++) s.box([m - .5 + k * .2, .4, .09], [m - .4 + k * .2, 2.84, .11], GOLD, { skip: 'z' }); s.tube([[.1 + e * .13, .8, .19], [.1 + e * .13, 2.2, .19]], .024, GOLD, 8, true); }
  s.box([-4.5, 4.55, .05], [4.7, 4.95, 4.3], BRONZE, { bevel: .03, skip: 'z' }); under(s, -4.3, 4.5, .1, 4.1, 4.54, ALABASTER);
  for (const x of [-2.2, 2.4]) s.lamp({ at: [x, 4.3, 2.6], colour: WARM, power: 46, reach: 9, kind: 'lamp' });
}
/** a face that looks down */
const under = (s: Shape, x0: number, x1: number, z0: number, z1: number, y: number, by: typeof PALE): void => s.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], by);
function columns(s: Shape): void {
  const h = COLUMN.half, high = A.sill - RAFT;
  const one = (x: number, z: number): void => { s.box([x - h, RAFT, z - h], [x + h, A.sill, z + h], JADE, { skip: 'yY', bevel: .05 }); s.box([x - h - .05, RAFT, z - h - .05], [x + h + .05, RAFT + .35, z + h + .05], BRONZE, { skip: 'y', bevel: .02 }); s.box([x - h - .05, RAFT + high - .5, z - h - .05], [x + h + .05, RAFT + high - .3, z + h + .05], GOLD, { bevel: .02 }); };
  for (const z of COLUMNS) one(COLUMN.x, z); for (const x of [145.3, 153.1, 160.9]) for (const z of [-135.45, -112.1]) one(x, z); for (const z of [-127.7, -119.9]) one(160.9, z);
}
/** n flat sides round the middle: from r0 at y0 to r1 at y1 */
function drum(s: Shape, r0: number, y0: number, r1: number, y1: number, by: typeof PALE, n = 32): void {
  for (let i = 0; i < n; i++) { const p = (q: number, k: number, y: number): V3 => [A.x + Math.sin(k / n * 6.2832) * q, y, A.z + Math.cos(k / n * 6.2832) * q]; s.quad(p(r0, i, y0), p(r0, i + 1, y0), p(r1, i + 1, y1), p(r1, i, y1), by); }
}
/** the neck opens in four steps to the round floor; over it the ballroom, all glass and gold, lit from within, and its broad flat lid */
function ballroom(s: Shape): void {
  for (const [i, r] of [13.3, 14.8, 16.3, 17.7].entries()) { const y = A.neck + i * 3, was = i ? [13.3, 14.8, 16.3][i - 1]! : 12.2; drum(s, was, y, r, y + .02, { ...ALABASTER, glow: .03 }); drum(s, r, y + .02, r, y + 2.7, WALL); drum(s, r + .06, y + 2.7, r + .06, y + 3, GOLD); }
  const n = 32, g = A.r - .3; drum(s, g, A.ball, g, A.lid, { scan: 'plain', tint: [1, .68, .34], glow: .07, wet: .8 });
  for (let i = 0; i < n; i++) { const t = i / n * 6.2832; s.at([A.x + Math.sin(t) * g, A.ball, A.z + Math.cos(t) * g], i / n * 360, () => { s.box([-.1, 0, -.05], [.1, 9.5, .26], GOLD, { skip: 'zyY' }); const w = Math.PI * g / n; for (const y of [1.1, 6.2]) s.box([-w, y - .05, 0], [w, y + .05, .12], GOLD, { skip: 'zxX' }); }); }
  drum(s, A.r + .3, A.ball - .35, A.r + .3, A.ball, COVE); drum(s, g, A.lid, A.r + .9, A.lid + .02, COVE); drum(s, A.r + .9, A.lid + .02, A.r + .9, A.top, GOLD); drum(s, A.r + .9, A.top, 9, A.top + .05, WALL);
}
export function tower(s: Shape): void {
  face(s, 0, A.x - LOBBY.x, RAFT, () => lobby(s)); columns(s);
  // the lobby's other three walls, plain pale stone behind the columns, and the ceiling between it and the edge of the house
  for (const side of [1, 2, 3] as const) face(s, side, 9, RAFT, () => { s.quad([-9.2, 0, 0], [9.2, 0, 0], [9.2, 9.4, 0], [-9.2, 9.4, 0], WALL); s.box([-9.2, 0, 0], [9.2, .5, .05], JADE, { skip: 'zy' }); });
  const y = A.sill, q = A.half; under(s, A.x - q, A.x + q, A.z - q, A.z + q, y - .02, WALL); for (const side of [0, 1, 3] as const) face(s, side, 0, y - .04, () => under(s, -q + .6, q - .6, q - .72, q - .6, 0, COVE));
  for (const side of [0, 1, 2, 3] as const) {
    face(s, side, q, y, () => { windows(s, q, 7, (A.open[0] - y) / 7, 9, side + 1); s.box([-q - .3, -.35, -.3], [q + .3, .3, .3], BRONZE, { bevel: .03 }); s.box([-q - .4, A.open[0] - y - .3, -.4], [q + .4, A.open[0] - y + .35, .4], WALL, { bevel: .04 }); });
    // the garden floor: dark behind its columns, a line of light under its ceiling
    face(s, side, 9.6, A.open[0], () => { s.quad([-9.6, 0, 0], [9.6, 0, 0], [9.6, 5.2, 0], [-9.6, 5.2, 0], { ...ALABASTER, glow: .025 }); for (let i = 0; i < 4; i++) s.box([-11.6 + i * 7.33, 0, 1.2], [-10.4 + i * 7.33, 5.2, 2.4], WALL, { skip: 'yY' }); });
    face(s, side, A.upper, A.open[1], () => { windows(s, A.upper, 7, (A.neck - A.open[1]) / 7, 9, side + 9); s.box([-A.upper - .3, -.3, -.3], [A.upper + .3, .3, .35], GOLD, { bevel: .03 }); });
  }
  under(s, A.x - A.upper, A.x + A.upper, A.z - A.upper, A.z + A.upper, A.open[1] - .02, COVE); s.quad([A.x - q, A.open[0] + .05, A.z + q], [A.x + q, A.open[0] + .05, A.z + q], [A.x + q, A.open[0] + .05, A.z - q], [A.x - q, A.open[0] + .05, A.z - q], PALE);
  ballroom(s);
}
