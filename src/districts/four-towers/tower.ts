// The ballroom tower: a lobby 9 m high behind glass, seven floors, a floor left open for a garden, seven more, and on top the round ballroom like a lantern of gold.
// Its faces are calm: every window like the next, and half of them dark, for nobody lives behind those.
import type { Shape, V3 } from '../../look/parts/shape';
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import type { Green } from '../../look/green/green';
import { dice } from '../../look/stand/street';
import { between, turned } from '../../look/things/make';
import { hedge } from '../cloud-gardens/plants';
import { gallery } from './gallery';
import { A, B, COLUMN, COLUMNS, COLUMNS_B, LIFT_B, LOBBY, OUT, RAFT, Y } from './plan';
import { ALABASTER, BAND, BRONZE, COVE, CRYSTAL, GLASS, GOLD, JADE, PALE, WALL, WARM } from './stone';

/** where a face of a square house stands: 0 west to the road, 1 south, 2 east, 3 north; `out` from the middle. +x runs along it, +z looks out of it */
const TURN = [-90, 0, 90, 180] as const;
type Side = 0 | 1 | 2 | 3; type Mid = { x: number; z: number };
export function face(s: Shape, side: Side, out: number, y: number, draw: () => void, m: Mid = A): void { const t = TURN[side] * Math.PI / 180; s.at([m.x + Math.sin(t) * out, y, m.z + Math.cos(t) * out], TURN[side], draw); }

const { living, bedroom, kitchen, noodles, herbs, corridor, mahjong, workshop } = ROOMS, LIVED = [living, bedroom, kitchen, living, bedroom, corridor, herbs, living, bedroom, mahjong, kitchen, living, noodles, bedroom, workshop, mahjong] as const;
/** A lit window with somebody's room behind it. Each has a room, a brightness and a warmth of its own, and from its brightness the pane takes curtains, a blind or a dark night (../../look/parts/panes.ts).
 *  In one of eight people sit at a table; no shops: the white teapot of one of them stood in every third window like a man on a chair */
export function home(s: Shape, x: number, y: number, z: number, wide: number, tall: number, n: number): void {
  const d = (k: number): number => hash2(n, k), warm = d(75); s.pane({ at: [x, y, z], wide, tall, room: LIVED[Math.floor(d(71) * LIVED.length)]!, lit: .26 + d(73) * d(74) * .5, colour: [1, .84 + warm * .2, .66 + warm * .42] });
}
/** a wall of windows: `half` its half width, `floors` storeys of `high` m; the glass lies .35 m deep between fins of pale stone */
export function windows(s: Shape, half: number, floors: number, high: number, bays: number, seed: number, fine = 5, /** the first storey it draws: under it something else stands */ from = 0): void {
  const r = dice(seed * 37 + 11), w = 2 * half / bays, top = floors * high;
  for (let i = 0; i <= bays; i++) { const x = -half + i * w, wide = i % bays ? .13 : .3; s.box([Math.max(-half, x - wide), from * high, -.36], [Math.min(half, x + wide), top, .12], WALL, { skip: 'zyY' }); if (i % bays) s.box([x - .02, from * high, .12], [x + .02, top, .17], BRONZE, { skip: 'zyY' }); }
  for (let f = from; f <= floors; f++) s.box([-half, Math.max(0, f * high - .3), -.36], [half, Math.min(top, f * high + .22), .04], WALL, { skip: 'zxX' });
  for (let f = from; f < floors; f++) for (let i = 0; i < bays; i++) {
    // a home is two or three windows wide: what is lit is lit together
    const lit = Math.sin(seed * 7.3 + f * 3.7 + Math.floor((i + f) / 3) * 5.1) > .28, a = -half + i * w + .13, b = a + w - .26, y0 = f * high + .22, y1 = (f + 1) * high - .3; between(r, .8, 1.15);
    // (a room behind it, each window its own: a sheet of one glowing colour stood there, 3 m high, and from the Kite Roofs one looks right at them)
    if (lit) home(s, a, y0, -.35, b - a, y1 - y0, seed * 1301 + f * 67 + i); else s.quad([a, y0, -.35], [b, y0, -.35], [b, y1, -.35], [a, y1, -.35], GLASS);
    if (lit) { const c = a + (b - a) * between(r, .12, .3); s.quad([a, y0, -.3], [c, y0, -.3], [c, y1, -.3], [a, y1, -.3], { scan: 'plain', tint: [.5, .42, .32] }); }
    // (a rail inside each: from the road nobody sees it past the fifth floor)
    if (f < fine) s.box([a, y0 + .92, -.3], [b, y0 + .97, -.24], BRONZE, { skip: 'zxX' });
  }
}
/** a vase as tall as a child with one bare branch in it, on a block of green stone */
function vase(s: Shape, x: number, z: number, seed: number): void {
  const r = dice(seed), y = .9; s.box([x - .3, 0, z - .3], [x + .3, y, z + .3], JADE, { skip: 'y', bevel: .015 });
  turned(s, [x, y, z], [[.09, 0], [.17, .1], [.22, .24], [.235, .36], [.21, .5], [.14, .62], [.08, .7], [.1, .78]], { scan: 'plain', tint: [.5, .56, .53], wet: 1, grime: .02 }, 22);
  for (let i = 0; i < 4; i++) { const lean = between(r, -.5, .5), up = between(r, 1, 1.7); s.tube([[x, y + .74, z], [x + lean * .3, y + .74 + up * .5, z + .04], [x + lean, y + .74 + up, z + between(r, -.1, .15)]], .012, { scan: 'plain', tint: [.1, .06, .04] }, 5); }
}
/** rings of crystal, one under the other */
function chandelier(s: Shape, x: number, y: number, z: number): void {
  s.box([x - .01, y, z - .01], [x + .01, 9.1, z + .01], BRONZE, { skip: 'yY' });
  for (const [q, h] of [[.78, 0], [.58, -.5], [.36, -1]] as const) { s.tube(Array.from({ length: 25 }, (_, i): V3 => [x + Math.cos(i / 24 * 6.2832) * q, y + h, z + Math.sin(i / 24 * 6.2832) * q]), .02, GOLD, 5); for (let i = 0; i < 16; i++) { const t = i / 16 * 6.2832, a = x + Math.cos(t) * q, b = z + Math.sin(t) * q; s.box([a - .016, y + h - .34, b - .016], [a + .016, y + h - .02, b + .016], CRYSTAL, { skip: 'Y' }); } }
}
/** The house's lift in one bay of a lobby: a wall of green stone as high as the first rail of bronze, its mouth in a frame of gold, and the car, all pale stone and light. Its two
 *  leaves move (lift.ts). `a` to `b`: the bay; `mid`: the mouth's middle */
function liftBay(s: Shape, a: number, b: number, mid: number): void {
  const w = LIFT_B.half, h = LIFT_B.high, back = LOBBY.x - LIFT_B.back, l = mid - w, r = mid + w;
  for (const [c, d] of [[a, l - .1], [r + .1, b]] as const) { s.box([c, .012, -.06], [d, 3, .05], JADE, { skip: 'yz', bevel: .01 }); s.box([(c + d) / 2 - .3, .5, .05], [(c + d) / 2 + .3, 2.5, .07], { ...ALABASTER, glow: .03 }, { skip: 'z' }); }
  s.box([l - .1, h, -.06], [r + .1, 3, .05], JADE, { skip: 'xXz', bevel: .01 }); for (const x of [l - .05, r + .05]) s.box([x - .05, .012, -.2], [x + .05, h, .09], GOLD, { skip: 'y', bevel: .01 }); s.box([l - .1, h, -.2], [r + .1, h + .1, .09], GOLD, { bevel: .01 }); s.box([l, h + .24, .05], [r, h + .28, .06], { ...COVE, glow: .5 }, { skip: 'z' });
  // the car
  s.quad([l, 0, back], [r, 0, back], [r, h, back], [l, h, back], WALL); s.quad([l, 0, -.06], [l, 0, back], [l, h, back], [l, h, -.06], WALL); s.quad([r, 0, back], [r, 0, -.06], [r, h, -.06], [r, h, back], WALL); s.quad([l, h, back], [r, h, back], [r, h, -.06], [l, h, -.06], WALL);
  for (const x of [mid - .62, mid, mid + .62]) s.box([x - .24, .3, back], [x + .24, 2.2, back + .02], x === mid ? { ...ALABASTER, glow: .04 } : JADE, { skip: 'z' }); s.tube([[l + .1, .98, back + .07], [r - .1, .98, back + .07]], .018, GOLD, 8); s.box([mid - .5, h - .03, back / 2 - .3], [mid + .5, h - .005, back / 2 + .3], { ...COVE, glow: .5 }, { skip: 'Y' });
  s.box([l, h + .1, back], [r, h + .16, -.06], BRONZE, { skip: 'yz' }); s.lamp({ at: [mid, h - .35, back / 2], colour: WARM, power: 30, reach: 6, kind: 'lamp' });
}
/** `lift`: in the lobby's southern bay is the way up to the gallery. `lamps`: how many hang under the roof over the door; one is as bright as two */
export interface Foot { lift?: true; lamps?: 1 | 2 }
/** the lobby: 1.8 m of it can be seen into, and that is enough. Its back wall is green stone and lit alabaster by turns. `at`: the columns before it; `half` its width */
function lobby(s: Shape, at: readonly number[], half: number, { lift, lamps = 2 }: Foot): void {
  const deep = LOBBY.x - LOBBY.back + .02, h = 9.4, bays = [0, 1, 2].map((i) => [at[i]! + 1.05, at[i + 1]! - 1.05] as const), mid = (bays[1]![0] + bays[1]![1]) / 2;
  s.quad([-half, .012, 0], [half, .012, 0], [half, .012, deep], [-half, .012, deep], JADE); s.quad([-half, 9.1, deep], [half, 9.1, deep], [half, 9.1, 0], [-half, 9.1, 0], COVE); s.quad([-half, 0, deep], [half, 0, deep], [half, h, deep], [-half, h, deep], WALL);
  bays.forEach(([a, b], n) => {
    const up = lift && n === 2; if (up) liftBay(s, a, b, (a + b) / 2);
    const w = (b - a) / 6; for (let i = 0; i < 6; i++) { const x = a + i * w, bright = n === 1 ? i === 2 || i === 3 : i === 1 || i === 4; s.box([x + .04, .3, deep], [x + w - .04, 8.6, deep + (bright ? .03 : .06)], bright ? ALABASTER : JADE, { skip: 'zy' }); s.box([x - .02, .3, deep], [x + .02, 8.6, deep + .1], BRONZE, { skip: 'zy' }); }
    if (!up) chandelier(s, (a + b) / 2, 6.9, deep / 2); s.lamp({ at: [(a + b) / 2, 5.6, .5], colour: WARM, power: 90, reach: 13, kind: 'room' });
    if (n !== 1 && !up) for (const e of [-1, 1]) vase(s, (a + b) / 2 + e * 1.4, deep * .55, n * 10 + e);
    // the front itself: posts and rails of bronze, 9 m of glass so clean that one doesn't see it
    for (let i = 0; i <= 4; i++) { const x = a + (b - a) * i / 4; if (up || (n === 1 && i === 2)) { s.box([x - .035, 3.1, -.05], [x + .035, 9.1, .06], BRONZE, { skip: 'yY' }); continue; } s.box([x - .035, 0, -.05], [x + .035, 9.1, .06], BRONZE, { skip: 'yY' }); }
    for (const y of [3.05, 6.1, 9.02]) s.box([a, y - .05, -.05], [b, y + .05, .07], BRONZE, { skip: 'xX' }); if (!up) s.box([a, 0, -.05], [b, .22, .08], BRONZE, { skip: 'yxX' });
  });
  // the house's door: two leaves of bronze, each with a long handle, and its roof of bronze with light under it
  for (const e of [-1, 1]) { const m = mid + e * .62; s.box([m - .58, .22, .02], [m + .58, 3, .09], { ...BRONZE, tint: [.3, .2, .1] }, { bevel: .012 }); for (let k = 0; k < 5; k++) s.box([m - .5 + k * .2, .4, .09], [m - .4 + k * .2, 2.84, .11], GOLD, { skip: 'z' }); s.tube([[mid + e * .13, .8, .19], [mid + e * .13, 2.2, .19]], .024, GOLD, 8, true); }
  s.box([mid - 4.6, 4.55, .05], [mid + 4.6, 4.95, 4.3], BRONZE, { bevel: .03, skip: 'z' }); under(s, mid - 4.4, mid + 4.4, .1, 4.1, 4.54, ALABASTER);
  for (const x of lamps > 1 ? [-2.3, 2.3] : [0]) s.lamp({ at: [mid + x, 4.3, 2.6], colour: WARM, power: x ? 46 : 86, reach: x ? 9 : 10, kind: 'lamp' });
}
/** a face that looks down */
export const under = (s: Shape, x0: number, x1: number, z0: number, z1: number, y: number, by: typeof PALE): void => s.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], by);
function columns(s: Shape, front: readonly number[]): void {
  const h = COLUMN.half, high = A.sill - RAFT;
  const one = (x: number, z: number): void => { s.box([x - h, RAFT, z - h], [x + h, A.sill, z + h], JADE, { skip: 'yY', bevel: .05 }); s.box([x - h - .05, RAFT, z - h - .05], [x + h + .05, RAFT + .35, z + h + .05], BRONZE, { skip: 'y', bevel: .02 }); s.box([x - h - .05, RAFT + high - .5, z - h - .05], [x + h + .05, RAFT + high - .3, z + h + .05], GOLD, { bevel: .02 }); };
  for (const z of front) one(COLUMN.x, z); for (const x of [145.3, 153.1, 160.9]) for (const z of [front[0]!, front[3]!]) one(x, z); for (const z of [front[1]!, front[2]!]) one(160.9, z);
}
/** n flat sides round the middle: from r0 at y0 to r1 at y1 */
function drum(s: Shape, r0: number, y0: number, r1: number, y1: number, by: typeof PALE, n = 32): void {
  for (let i = 0; i < n; i++) { const p = (q: number, k: number, y: number): V3 => [A.x + Math.sin(k / n * 6.2832) * q, y, A.z + Math.cos(k / n * 6.2832) * q]; s.quad(p(r0, i, y0), p(r0, i + 1, y0), p(r1, i + 1, y1), p(r1, i, y1), by); }
}
/** polished stone in two pale colours by turns, a thread of dark between them, and a green lozenge where four meet */
function inlay(s: Shape, at: readonly number[], n: number): void {
  const r = dice(503), y = A.ball + .014, p = (q: number, k: number, up = 0): V3 => { const t = k / n * 6.2832; return [A.x + Math.sin(t) * q, y + up, A.z + Math.cos(t) * q]; }, cut = .012;
  for (let i = 0; i + 1 < at.length; i++) for (let k = 0; k < n; k++) {
    const a = at[i]!, b = at[i + 1]!, e = cut / b * n / 6.2832, m = between(r, .93, 1.05), by: typeof PALE = { scan: 'plain', tint: (i + k) % 2 ? [.6 * m, .54 * m, .44 * m] : [.4 * m, .33 * m, .24 * m], wet: 1, grime: .02 };
    s.quad(p(a, k, -.003), p(a, k + 1, -.003), p(b, k + 1, -.003), p(b, k, -.003), BAND); s.quad(p(b - cut, k + e), p(b - cut, k + 1 - e), p(a + cut, k + 1 - e), p(a + cut, k + e), by);
    if (i) { const h = .17, w = h / a * n / 6.2832; s.quad(p(a + h, k, .003), p(a, k + w, .003), p(a - h, k, .003), p(a, k - w, .003), JADE); }
  }
}
/** the ballroom itself: a round floor with nothing on it. Rings of pale and green stone, eight columns, the lifts behind gold in the middle */
function hall(s: Shape, g: number): void {
  const y = A.ball, ring = (r0: number, r1: number, up: number, by: typeof PALE): void => { for (let i = 0; i < 32; i++) { const p = (q: number, k: number): V3 => [A.x + Math.sin(k / 32 * 6.2832) * q, y + up, A.z + Math.cos(k / 32 * 6.2832) * q]; s.quad(p(r1, i), p(r1, i + 1), p(r0, i + 1), p(r0, i), by, { u0: i * .4, v0: r0 }); } };
  inlay(s, [13, 14.45, 15.9, g + .5], 40); ring(12.4, 13, .014, BAND); ring(12.34, 12.4, .015, GOLD); ring(4.4, 10.3, .012, BAND); inlay(s, [10.2, 11.27, 12.34], 32); ring(4.34, 4.4, .015, GOLD); ring(2, 4.34, .014, BAND);
  for (let i = 0; i < 32; i++) { const p = (q: number, k: number): V3 => [A.x + Math.sin(k / 32 * 6.2832) * q, A.lid - .02, A.z + Math.cos(k / 32 * 6.2832) * q]; s.quad(p(2, i), p(2, i + 1), p(g, i + 1), p(g, i), WALL); }
  for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * 6.2832; s.at([A.x + Math.cos(t) * 11.2, y, A.z + Math.sin(t) * 11.2], -t * 180 / Math.PI, () => { s.box([-.78, 0, -.78], [.78, 9.5, .78], JADE, { skip: 'yY', bevel: .06 }); s.box([-.86, 0, -.86], [.86, .3, .86], GOLD, { skip: 'y', bevel: .02 }); s.box([-.86, 8.9, -.86], [.86, 9.1, .86], GOLD, { bevel: .02 }); }); }
  for (const side of [0, 1, 2, 3] as const) face(s, side, 2.74, y, () => { s.box([-2.76, 0, -.1], [2.76, 9.5, 0], JADE, { skip: 'zyY' }); for (const x of [-1.35, 1.35]) { s.box([x - .85, .02, 0], [x + .85, 3, .05], GOLD, { skip: 'zy', bevel: .01 }); s.box([x - .012, .02, .05], [x + .012, 3, .056], BAND, { skip: 'z' }); } for (const x of [-2.5, 0, 2.5]) s.box([x - .12, 0, 0], [x + .12, 9.4, .08], ALABASTER, { skip: 'zyY' }); });
  for (let i = 0; i < 4; i++) { const t = i / 4 * 6.2832, x = A.x + Math.cos(t) * 7.4, z = A.z + Math.sin(t) * 7.4; s.at([x, y - 1.2, z], 0, () => chandelier(s, 0, 8.6, 0)); s.box([x - .01, y + 8.3, z - .01], [x + .01, A.lid, z + .01], BRONZE, { skip: 'yY' }); s.lamp({ at: [x, y + 6, z], colour: WARM, power: 95, reach: 14, kind: 'room' }); }
}
/** the neck opens in four steps to the round floor; over it the ballroom, all glass and gold, lit from within, and its broad flat lid */
/** `alone`: only what one sees from within, for a place that has no tower under it */
export function ballroom(s: Shape, alone = false): void {
  if (!alone) for (const [i, r] of [13.3, 14.8, 16.3, 17.7].entries()) { const y = A.neck + i * 3, was = i ? [13.3, 14.8, 16.3][i - 1]! : 12.2; drum(s, was, y, r, y + .02, { ...ALABASTER, glow: .03 }); drum(s, r, y + .02, r, y + 2.7, WALL); drum(s, r + .06, y + 2.7, r + .06, y + 3, GOLD); }
  const n = 32, g = A.r - .3, lit = { scan: 'plain', tint: [1, .68, .34], glow: .022, wet: .8 } as const, night = { ...GLASS, tint: [.05, .06, .075] } as const;
  // (glass seen from outside is the light within; from inside it is the dark gorge. Over the door to the bridge it begins higher up)
  const pane = (a: V3, b: V3, y0: number, y1: number): void => { const p = (q: V3, y: number): V3 => [q[0], y, q[2]], back = (q: V3, y: number): V3 => [A.x + (q[0] - A.x) * .996, y, A.z + (q[2] - A.z) * .996]; s.quad(p(a, y0), p(b, y0), p(b, y1), p(a, y1), lit); s.quad(back(b, y0), back(a, y0), back(a, y1), back(b, y1), night); };
  const rim = (k: number): V3 => [A.x + Math.sin(k / n * 6.2832) * g, 0, A.z + Math.cos(k / n * 6.2832) * g], over = A.ball + OUT.high;
  for (let i = 0; i < n; i++) { const a = rim(i), b = rim(i + 1); if (i !== 7 && i !== 8) { pane(a, b, A.ball, A.lid); continue; } pane(a, b, over, A.lid); const z = i === 7 ? OUT.z1 : OUT.z0, t = (z - a[2]) / (b[2] - a[2]), m: V3 = [a[0] + (b[0] - a[0]) * t, 0, z]; if (i === 7) pane(a, m, A.ball, over); else pane(m, b, A.ball, over); }
  for (const z of [OUT.z0 - .09, OUT.z1 + .09]) s.box([OUT.x - .3, A.ball, z - .09], [OUT.x + .3, over, z + .09], GOLD, { skip: 'yY', bevel: .015 }); s.box([OUT.x - .3, over, OUT.z0 - .18], [OUT.x + .35, over + .2, OUT.z1 + .18], GOLD, { bevel: .02 });
  hall(s, g);
  for (let i = 0; i < n; i++) { const t = i / n * 6.2832; s.at([A.x + Math.sin(t) * g, A.ball, A.z + Math.cos(t) * g], i / n * 360, () => { const door = i === 8, w = Math.PI * g / n; s.box([-.1, door ? OUT.high : 0, -.12], [.1, 9.5, .26], GOLD, { skip: 'yY' }); for (const y of door ? [6.2] : [1.1, 6.2]) s.box([-w, y - .05, 0], [w, y + .05, .12], GOLD, { skip: 'zxX' }); }); }
  if (alone) return;
  drum(s, A.r + .3, A.ball - .35, A.r + .3, A.ball, COVE); drum(s, g, A.lid, A.r + .9, A.lid + .02, COVE); drum(s, A.r + .9, A.lid + .02, A.r + .9, A.top, GOLD); drum(s, A.r + .9, A.top, 9, A.top + .05, WALL);
}
/** what a tower stands on: the lobby and the columns round it */
export function foot(s: Shape, m: Mid, at: readonly number[], half: number, own: Foot = {}): void {
  face(s, 0, m.x - LOBBY.x, RAFT, () => lobby(s, at.map((z) => z - m.z), half, own), m); columns(s, at);
  // the lobby's other three walls, plain pale stone behind the columns, and the ceiling between it and the edge of the house
  for (const side of [1, 2, 3] as const) face(s, side, side === 2 ? 9 : half - 4, RAFT, () => { const w = side === 2 ? half - 3.8 : 9.2; s.quad([-w, 0, 0], [w, 0, 0], [w, 9.4, 0], [-w, 9.4, 0], WALL); s.box([-w, 0, 0], [w, .5, .05], JADE, { skip: 'zy' }); }, m);
  under(s, m.x - 13, m.x + 13, m.z - half, m.z + half, A.sill - .02, WALL); for (const side of [0, 1, 3] as const) face(s, side, 0, A.sill - .04, () => { const o = side ? half : 13, w = side ? 13 : half; under(s, -w + .6, w - .6, o - .72, o - .6, 0, COVE); }, m);
}
/** the garden tower: three houses, each set back from the one below, and a clipped hedge along each step. Its windows stand further apart */
export function gardenTower(s: Shape, g: Green): void {
  foot(s, B, COLUMNS_B, 12, { lift: true, lamps: 1 }); gallery(s);
  for (const [n, [x, deep, wide, y0, y1]] of B.bodies.entries()) {
    const m = { x, z: B.z }, floors = Math.round((y1 - y0) / 4.7);
    for (const side of [0, 1, 2, 3] as const) face(s, side, side % 2 ? wide : deep, y0, () => { const w = side % 2 ? deep : wide; windows(s, w, floors, (y1 - y0) / floors, Math.round(w / 1.7), side + 20 + n * 5, 5, /* (the long gallery's glass) */ !n && !side ? 1 : 0); s.box([-w - .3, -.3, -.3], [w + .3, .3, .3], BRONZE, { bevel: .03 }); s.box([-w - .35, y1 - y0 - .3, -.4], [w + .35, y1 - y0 + .6, .35], WALL, { bevel: .04 }); }, m);
    s.quad([x - deep, y1 + .05, B.z + wide], [x + deep, y1 + .05, B.z + wide], [x + deep, y1 + .05, B.z - wide], [x - deep, y1 + .05, B.z - wide], PALE);
    // (52 and 86 m over the road: leaves as many as those below would cost ten thousand triangles that nobody sees. The upper one is its shape alone)
    if (!n) hedge(g, s, 40, [x - deep + .7, B.z - wide + .6], [x - deep + .7, B.z + wide - .6], y1 + .4, .2, .62); else if (n < 2) s.box([x - deep + .45, y1 + .3, B.z - wide + .6], [x - deep + .95, y1 + 1, B.z + wide - .6], { scan: 'plain', tint: [.03, .055, .02], wet: 0, grime: .4 }, { skip: 'y' });
  }
  for (const side of [0, 1, 2, 3] as const) face(s, side, side % 2 ? 7 : 8.4, 416, () => { const w = side % 2 ? 8.4 : 7; s.quad([-w, 0, 0], [w, 0, 0], [w, 5.6, 0], [-w, 5.6, 0], { ...ALABASTER, glow: .025 }); }, { x: 153.2, z: B.z });
}
/** The first tower's south side, which fills half the picture from the court: green stone and lit alabaster by turns behind the columns, a line of brass at each storey's height,
 *  the raft's own floor before it, and two troughs of light at its edge, or all of it would be one black wall as soon as the sun is off it */
function southSide(s: Shape): void {
  const out = 9, wide = 9.2, edge = A.half - .06; s.box([A.x - 9, Y - .1, A.z + edge], [A.x + A.half, RAFT + .012, A.z + A.half + .1], JADE, { skip: 'zy', bevel: .015 }); s.box([A.x - 9, RAFT - .07, A.z + A.half + .1], [A.x + A.half, RAFT - .04, A.z + A.half + .115], COVE, { skip: 'zxX' });
  for (let i = 0; i < 9; i++) { const a = A.x - 9 + i * 22 / 9, b = a + 22 / 9; s.quad([a, RAFT + .013, A.z + A.half], [b, RAFT + .013, A.z + A.half], [b, RAFT + .013, A.z + out], [a, RAFT + .013, A.z + out], i % 2 ? PALE : { ...PALE, tint: [1.18, 1.12, 1.02] }, { u0: a, v0: 0 }); }
  face(s, 1, out, RAFT, () => {
    const n = 18, w = wide * 2 / n;
    for (let i = 0; i < n; i++) { const x = -wide + i * w, bright = i % 6 === 1 || i % 6 === 4; s.box([x + .05, .5, 0], [x + w - .05, 8.7, bright ? .04 : .08], bright ? { ...ALABASTER, glow: .034 } : { ...JADE, tint: [.12, .26, .2] }, { skip: 'zy' }); s.box([x - .02, .5, 0], [x + .02, 8.7, .12], BRONZE, { skip: 'zyY' }); }
    for (const y of [.5, 3.05, 6.1, 8.7]) s.box([-wide, y - .04, 0], [wide, y + .04, .14], GOLD, { skip: 'zxX' });
  });
  for (const x of [-7.8, 0]) { s.box([A.x + x - 1.1, RAFT, A.z + 11.6], [A.x + x + 1.1, RAFT + .16, A.z + 11.9], BRONZE, { skip: 'y', bevel: .01 }); s.box([A.x + x - 1.05, RAFT + .161, A.z + 11.64], [A.x + x + 1.05, RAFT + .165, A.z + 11.86], { ...COVE, glow: .5 }, { skip: 'yxXzZ' }); s.lamp({ at: [A.x + x, RAFT + .9, A.z + 11.9], colour: WARM, power: 70, reach: 11, kind: 'lamp' }); }
}
export function tower(s: Shape): void {
  foot(s, A, COLUMNS, 13); southSide(s);
  const y = A.sill, q = A.half;
  for (const side of [0, 1, 2, 3] as const) {
    face(s, side, q, y, () => { windows(s, q, 7, (A.open[0] - y) / 7, 9, side + 1); s.box([-q - .3, -.35, -.3], [q + .3, .3, .3], BRONZE, { bevel: .03 }); s.box([-q - .4, A.open[0] - y - .3, -.4], [q + .4, A.open[0] - y + .35, .4], WALL, { bevel: .04 }); });
    // the garden floor: dark behind its columns, a line of light under its ceiling
    face(s, side, 9.6, A.open[0], () => { s.quad([-9.6, 0, 0], [9.6, 0, 0], [9.6, 5.2, 0], [-9.6, 5.2, 0], { ...ALABASTER, glow: .025 }); for (let i = 0; i < 4; i++) s.box([-11.6 + i * 7.33, 0, 1.2], [-10.4 + i * 7.33, 5.2, 2.4], WALL, { skip: 'yY' }); });
    face(s, side, A.upper, A.open[1], () => { windows(s, A.upper, 7, (A.neck - A.open[1]) / 7, 9, side + 9); s.box([-A.upper - .3, -.3, -.3], [A.upper + .3, .3, .35], GOLD, { bevel: .03 }); });
  }
  under(s, A.x - A.upper, A.x + A.upper, A.z - A.upper, A.z + A.upper, A.open[1] - .02, COVE); s.quad([A.x - q, A.open[0] + .05, A.z + q], [A.x + q, A.open[0] + .05, A.z + q], [A.x + q, A.open[0] + .05, A.z - q], [A.x - q, A.open[0] + .05, A.z - q], PALE);
  ballroom(s);
}
