// What stands in the middle of the street of shut stalls: the mast of an old ship, where whoever shuts for good hangs up the key. Three iron hoops full of keys and locks on red thread turn on it in the
// wind from the sea (wheel.ts), high enough to walk under. Behind it stands her capstan, down by the railing her anchor, and on its chain are the locks that nobody has a key for any more.
import { atOnce } from '../../core/breath';
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { lantern } from '../../look/parts/parts';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { ball, plain, turned, wire } from '../../look/things/make';
import { Y } from './plan';

/** the mast, the capstan and the anchor: x, z */ export const MAST = [1, 176] as const, CAPSTAN = [1, 190.5] as const, ANCHOR = [1, 233.8] as const;
/** m its bars reach from its middle, and how high they are */ export const BARS = { long: 1.75, y: 1.02 } as const;
/** a hoop: m over the street, half as wide, threads on it, the shortest and the longest thread, and how it turns by itself (radians a second) */
export const HOOPS = [{ y: 5.7, r: 3.7, threads: 64, from: 1.3, to: 2.75, turns: .1 }, { y: 7.7, r: 2.75, threads: 46, from: 1, to: 2.3, turns: -.14 }, { y: 9.5, r: 1.8, threads: 30, from: .8, to: 1.9, turns: .19 }] as const;
/** the plinth, half as wide, and as high as a seat; the drum on it with the locks */ export const FOOT = { r: 1.5, seat: .48, drum: .9, high: 1.34 } as const;
const TOP = 11.8, OAK: Paint = { scan: 'wood-dark', tint: [1.1, .8, .55], grime: .5, wet: .3 }, STONE: Paint = { scan: 'concrete-stained', tint: [.95, .88, .78], grime: .7, wet: .4 }, IRON = plain([.06, .065, .07], { wet: .5, metal: .5 }), RUST: Paint = { scan: 'metal-flaking', tint: [.75, .42, .28], grime: .6, wet: .3 }, THREAD = plain([.62, .03, .025], { glow: .02 }), CLOTH = plain([.6, .045, .03], { grime: .15 });
/** (they are small, and turn: a little light of their own, or from ten metres off they would be black crumbs) */
const METALS: readonly Paint[] = ([[.86, .56, .18], [.8, .47, .14], [.62, .6, .55], [.5, .27, .12], [.92, .66, .26]] as const).map((c) => plain(c, { metal: .75, wet: .75, glow: .035 }));
const metal = (n: number): Paint => METALS[n % METALS.length]!;

/** an old key as it hangs, its ring at 0 and its bit `long` below, flat to +z */
export function key(s: Shape, long: number, paint: Paint): void {
  const r = long * .2, p = (i: number, q: number): V3 => { const a = i / 6 * Math.PI * 2; return [Math.cos(a) * q, -r + Math.sin(a) * q, 0]; }, t = long * .035;
  for (let i = 0; i < 6; i++) { s.quad(p(i, r), p(i + 1, r), p(i + 1, r * .52), p(i, r * .52), paint, { normal: [0, 0, 1] }); s.quad(p(i + 1, r), p(i, r), p(i, r * .52), p(i + 1, r * .52), paint, { normal: [0, 0, -1] }); }
  s.tube([[0, -r * 1.9, 0], [0, -long, 0]], t, paint, 4); s.box([t * .5, -long + t, -t * .7], [long * .2, -long * .8, t * .7], paint);
}
/** a padlock, hanging by its bow at 0 */
export function lock(s: Shape, high: number, paint: Paint): void { const w = high * .36; s.box([-w, -high, -w * .36], [w, -high * .38, w * .36], paint, { bevel: high * .04 }); s.tube([[-w * .62, -high * .4, 0], [-w * .55, -high * .1, 0], [0, 0, 0], [w * .55, -high * .1, 0], [w * .62, -high * .4, 0]], high * .055, metal(2), 5); s.box([-high * .05, -high * .78, w * .36], [high * .05, -high * .58, w * .39], IRON); }

/** one hoop with all that hangs on it, round 0 at its own height */
export const hoop = (k: number): Shape => atOnce(hooping(k));
/** the same thread by thread (core/breath.ts) */
export function* hooping(k: number): Generator<undefined, Shape> {
  const { r, threads, from, to } = HOOPS[k]!, s = new Shape(), d = dice(71 + k * 13), n = 40, round = (a: number, q: number, y = 0): V3 => [Math.cos(a) * q, y, Math.sin(a) * q];
  s.tube(Array.from({ length: n + 1 }, (_, i) => round(i / n * Math.PI * 2, r)), .05, IRON, 6); s.tube([[0, -.16, 0], [0, .16, 0]], .26, IRON, 10, true);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.tube([round(a, .2), round(a, r)], .03, IRON, 5); s.tube([round(a, r * .96, .03), round(a, .2, .95)], .012, IRON, 3); }
  for (let i = 0; i < threads; i++) {
    yield;
    const a = (i + d() * .5) / threads * Math.PI * 2, long = from + (to - from) * (.5 + .5 * Math.sin(a * 3 + k * 2)) * (.72 + d() * .28), own = Math.floor(d() * 90); s.at(round(a, r), -a * 180 / Math.PI + 90, () => {
      s.tube([[0, 0, 0], [0, -long, 0]], .009, THREAD, 3); for (let y = -.22 - d() * .2, q = 0; y > -long + .3; y -= .2 + d() * .13, q++) s.at([(q % 2 ? 1 : -1) * .035, y, 0], d() * 360, () => { key(s, .24 + d() * .16, metal(own + q * 3)); });
      s.at([0, -long, 0], d() * 360, () => { if (i % 3 === 1) key(s, .5, metal(own)); else lock(s, .2 + d() * .1, metal(own + 1)); });
    });
  }
  // the lowest one carries the light: paper lanterns under its spokes, close to the mast
  if (!k) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.at(round(a, 1.5, -.72 - (i % 2) * .34), 0, () => { lantern(s, { size: i % 2 ? .3 : .25, colour: i % 2 ? [1, .5, .13] : [1, .22, .07] }); }); }
  s.lamps.length = 0; return s;
}
/** the pennant at the mast's head, from 0 to +x */
export function pennant(): Shape { const s = new Shape(), n = 12, p = (i: number, side: number): V3 => { const u = i / n; return [u * 3.4, side * .34 * (1 - u * .85) - u * u * .5, Math.sin(u * 8) * .2 * u]; }; for (let i = 0; i < n; i++) { s.quad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1), CLOTH); s.quad(p(i + 1, -1), p(i, -1), p(i, 1), p(i + 1, 1), CLOTH); } return s; }

function mast(s: Shape): void {
  const { r, seat, drum, high } = FOOT; turned(s, [0, 0, 0], [[r, 0], [r, seat - .05], [r - .05, seat], [drum, seat], [drum, high - .06], [drum - .06, high], [.16, high]], STONE, 8, { from: Math.PI / 8 });
  s.tube([[0, high - .1, 0], [0, 6, 0], [0, TOP, 0]], .17, OAK, 12, true); for (const y of [high + .08, 3.1, 4.6, 11.3]) s.tube([[0, y - .06, 0], [0, y + .06, 0]], .2, IRON, 12, true); ball(s, [0, TOP + .12, 0], .2, metal(0), 10);
  // the drum is nothing but locks: four chains round it
  for (const [j, y] of [.72, .92, 1.12, 1.3].entries()) for (let i = 0; i < 30; i++) { const a = (i + j * .5) / 30 * Math.PI * 2, q = drum * Math.cos(Math.PI / 8) / Math.max(...Array.from({ length: 8 }, (_, e) => Math.cos(a - e * Math.PI / 4))) + .045; s.at([Math.cos(a) * q, y, Math.sin(a) * q], 90 - a * 180 / Math.PI + ((i * 7) % 5 - 2) * 6, () => { lock(s, .15 + ((i * 5 + j * 3) % 7) * .012, metal(i * 3 + j)); }); }
  // in the paving two rings of brass, and keys let into it that all point to the mast
  for (const [q, w] of [[2.05, .05], [4.35, .07]] as const) for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, b = (i + 1) / 64 * Math.PI * 2, p = (g: number, e: number): V3 => [Math.cos(g) * e, .016, Math.sin(g) * e]; s.quad(p(a, q + w), p(a, q - w), p(b, q - w), p(b, q + w), BRASS, { normal: [0, 1, 0] }); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, u: V3 = [Math.cos(a), 0, Math.sin(a)], long = i % 2 ? .95 : 1.35, p = (e: number, o: number): V3 => [u[0] * e - u[2] * o, .016, u[2] * e + u[0] * o], flat = (e0: number, e1: number, o0: number, o1: number): void => { s.quad(p(e1, o0), p(e0, o0), p(e0, o1), p(e1, o1), BRASS, { normal: [0, 1, 0] }); }, out = 3.98; flat(out - long, out - .24, -.022, .022); flat(out - long, out - long + .2, .02, .16); for (let k = 0; k < 8; k++) { const c = k / 8 * Math.PI * 2, e = (k + 1) / 8 * Math.PI * 2, o = (g: number, q: number): V3 => p(out - .14 + Math.cos(g) * q, Math.sin(g) * q); s.quad(o(c, .14), o(c, .075), o(e, .075), o(e, .14), BRASS, { normal: [0, 1, 0] }); } }
}
const BRASS = plain([.62, .42, .15], { metal: .8, wet: .7, grime: .3 });
/** ropes from the mast's head to the houses on both sides, with small red flags: x, z and height where each is made fast */
const STAYS = [[-5.7, 166.5, 6.6], [-5.7, 172, 6.9], [-5.7, 180.5, 6.9], [-5.7, 186, 6.6], [7.7, 166.5, 6.6], [7.7, 172, 6.9], [7.7, 180.5, 6.9], [7.7, 186, 6.6]] as const;
function stays(s: Shape): void { for (const [x, z, y] of STAYS) { const a: V3 = [MAST[0], Y + 11, MAST[1]], b: V3 = [x, Y + y, z], n = 11, sag = .55, at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; wire(s, a, b, sag, .012); for (let i = 1; i < n; i++) { const p = at(i / n), q = at((i + .55) / n), m: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .36, (p[2] + q[2]) / 2], c = i % 3 ? CLOTH : GOLD; s.quad(p, m, m, q, c); s.quad(q, m, m, p, c); } } }
const GOLD = plain([.7, .42, .08], { grime: .15 });

/** the capstan with its six bars, the last turns of the rope still on it */
function capstan(s: Shape): void {
  turned(s, [0, 0, 0], [[1, 0], [1, .14], [.62, .16], [.42, .34], [.38, .7], [.5, .86], [.56, .9], [.56, 1.14], [.5, 1.2], [0, 1.22]], OAK, 12); for (const y of [.18, .92, 1.12]) s.tube([[0, y - .025, 0], [0, y + .025, 0]], y < .5 ? .64 : .58, IRON, 12, true);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, p = (q: number): V3 => [Math.cos(a) * q, BARS.y, Math.sin(a) * q]; s.tube([p(.4), p(BARS.long)], .05, OAK, 7, true); s.tube([p(BARS.long - .3), p(BARS.long - .22)], .06, IRON, 7, true); s.at(p(BARS.long - .26), -a * 180 / Math.PI, () => { s.tube([[0, 0, 0], [0, -.34, 0]], .009, THREAD, 3); s.at([0, -.3, 0], 90, () => { if (i % 2) lock(s, .24, metal(i)); else key(s, .36, metal(i)); }); }); }
  const ROPE = plain([.5, .39, .22], { grime: .4 }); s.tube(Array.from({ length: 61 }, (_, i): V3 => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * .47, .36 + i * .0058, Math.sin(a) * .47]; }), .034, ROPE, 5); for (let k = 0; k < 4; k++) s.tube(Array.from({ length: 21 }, (_, i): V3 => { const a = i / 20 * Math.PI * 2; return [1.05 + Math.cos(a) * (.42 - k * .03), .045 + k * .075, .95 + Math.sin(a) * (.42 - k * .03)]; }), .04, ROPE, 5);
}
/** let into the paving down the middle of the street, from the mast's ring to the anchor: a chain of brass, a link a metre. Nothing to stumble over: the locks' gang has its ground on it */
function inlaid(s: Shape): void {
  for (let i = 0, z = MAST[1] + 4.75; z < ANCHOR[1] - 1.4; z += .86, i++) { if (Math.abs(z - CAPSTAN[1]) < 1.35) continue; const long = .52, wide = i % 2 ? .05 : .2, n = 14, p = (k: number, q: number): V3 => { const a = k / n * Math.PI * 2; return [MAST[0] + Math.cos(a) * (wide + q), Y + .016, z + Math.sin(a) * (long + q)]; }; for (let k = 0; k < n; k++) s.quad(p(k, .035), p(k, -.035), p(k + 1, -.035), p(k + 1, .035), BRASS, { normal: [0, 1, 0] }); }
}

/** links of a heavy chain along a line, every other one on its edge */
function chain(s: Shape, line: readonly V3[], size: number): V3[] {
  const all: V3[] = []; let left = 0; for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!, d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d); let t = left; for (; t < long; t += size * 1.45) all.push([a[0] + d[0] * t / long, a[1] + d[1] * t / long, a[2] + d[2] * t / long]); left = t - long; }
  for (let i = 0; i + 1 < all.length; i++) { const a = all[i]!, b = all[i + 1]!, u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u) || 1, flat = Math.hypot(u[0], u[2]) || 1e-6, side: V3 = i % 2 ? [-u[2] / flat, 0, u[0] / flat] : [-u[0] * u[1] / (l * flat), flat / l, -u[2] * u[1] / (l * flat)], e = (along: number, off: number): V3 => [a[0] + u[0] / l * along * size + side[0] * off * size, a[1] + u[1] / l * along * size + side[1] * off * size, a[2] + u[2] / l * along * size + side[2] * off * size]; s.tube([e(-.3, 0), e(-.05, .42), e(1.05, .42), e(1.3, 0), e(1.05, -.42), e(-.05, -.42), e(-.3, 0)], size * .16, RUST, 6); }
  return all;
}
const LINE: readonly V3[] = [[0, 4.05, .1], [.5, 3.2, .5], [1.15, 1.8, 1], [1.7, .62, 1.45], [2.1, .13, 1.9], [2.6, .1, 2.7], [2.2, .1, 3.5], [1.2, .1, 3.8], [0, .1, 3.75], [-1.1, .1, 3.4], [-1.9, .1, 2.7], [-2.2, .1, 1.8]];
function anchor(s: Shape): void {
  s.box([-1.25, 0, -.75], [1.25, .42, .75], STONE, { bevel: .05 }); s.box([-.95, .42, -.5], [.95, .56, .5], STONE, { bevel: .03 });
  s.box([-.15, .6, -.12], [.15, 4, .12], RUST, { bevel: .05 }); s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = i / 12 * Math.PI * 2; return [0, 4.2 + Math.cos(a) * .27, Math.sin(a) * .27]; }), .06, RUST, 7);
  const arm = (t: number): V3 => { const a = t * 1.12; return [Math.sin(a) * 1.75, .78 + (1 - Math.cos(a)) * 1.75, 0]; }; s.tube(Array.from({ length: 17 }, (_, i) => arm(i / 8 - 1)), .17, RUST, 8, true);
  for (const k of [-1, 1]) { const [x, y] = arm(k), [bx, by] = arm(k * .68); for (const z of [-.02, .02]) for (const flip of [0, 1]) { const q: V3[] = [[x + k * .06, y + .3, z], [bx - k * .05, by + .1, z - .36], [bx + k * .12, by - .1, z], [bx - k * .05, by + .1, z + .36]]; if (flip) q.reverse(); s.quad(q[0]!, q[1]!, q[2]!, q[3]!, RUST); } }
  // the stock, a beam of oak across it, and what hangs on it
  s.box([-.13, 3.35, -1.55], [.13, 3.62, 1.55], OAK, { bevel: .04 }); for (const z of [-1.3, -.35, .35, 1.3]) s.box([-.15, 3.33, z - .05], [.15, 3.64, z + .05], IRON); const d = dice(9);
  for (let i = 0; i < 26; i++) { const z = -1.48 + i * .118; if (Math.abs(z) < .2) continue; const long = .35 + d() * 1.15; for (const x of [i % 2 ? .15 : -.15]) { s.tube([[x, 3.4, z], [x, 3.4 - long, z]], .009, THREAD, 3); for (let y = .2; y < long; y += .27) s.at([x, 3.4 - y, z], d() * 360, () => { key(s, .26 + d() * .12, metal(i + Math.round(y * 9))); }); s.at([x, 3.4 - long, z], d() * 360, () => { lock(s, .22, metal(i)); }); } }
  for (const [i, p] of chain(s, LINE, .2).entries()) for (const k of [0, 1]) if ((i * 5 + k * 3) % 4) s.at([p[0] + (k ? .1 : -.1), p[1] + .05, p[2] + (k ? -.04 : .06)], i * 67 + k * 140, () => { lock(s, p[1] < .3 ? .15 : .2, metal(i * 3 + k)); });
  for (const x of [-1, 1]) s.at([x * 1.02, .72, -.52], 0, () => { lantern(s, { size: .23, colour: x < 0 ? [1, .3, .08] : [1, .55, .15] }); });
}
export function keys({ walls: s }: Block): void {
  const n = s.lamps.length; s.at([MAST[0], Y, MAST[1]], 0, () => { mast(s); }); stays(s); inlaid(s); s.at([CAPSTAN[0], Y, CAPSTAN[1]], 15, () => { capstan(s); }); s.at([ANCHOR[0], Y, ANCHOR[1]], 0, () => { anchor(s); }); s.lamps.length = n;
  s.lamp({ at: [MAST[0], Y + 4.2, MAST[1] - .5], colour: [1, .52, .2], power: 46, reach: 11, kind: 'lamp' }); s.lamp({ at: [MAST[0], Y + 8.3, MAST[1] + .4], colour: [1, .6, .28], power: 26, reach: 8, kind: 'lamp' }); s.lamp({ at: [ANCHOR[0], Y + 1.2, ANCHOR[1] - 1.5], colour: [1, .5, .18], power: 24, reach: 7, kind: 'lamp' });
}
export function keySolids(): Solid[] {
  const wall = (x: number, z: number, y0: number, y1: number, hx: number, hz: number, turn = 0): Solid => ({ tone: 'wall', x, y: Y + (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, ...(turn ? { rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) } } : {}) }), [x, z] = MAST, [ax, az] = ANCHOR, { r, seat, drum, high } = FOOT, half = Math.tan(Math.PI / 8), c = Math.cos(Math.PI / 8);
  return [...[0, Math.PI / 4].flatMap((t) => [wall(x, z, 0, seat, r * c, r * c * half, t), wall(x, z, 0, seat, r * c * half, r * c, t)]), wall(x, z, seat, high, drum * c, drum * c), wall(x, z, high, TOP, .18, .18), wall(CAPSTAN[0], CAPSTAN[1], 0, 1.2, .55, .55), ...[0, 1, 2].map((i) => wall(CAPSTAN[0], CAPSTAN[1], BARS.y - .06, BARS.y + .06, BARS.long, .06, (15 + i * 60) * Math.PI / 180)), wall(ax, az, 0, .42, 1.25, .75), wall(ax, az, .42, 2.4, 1.6, .2), wall(ax, az, 2.4, 4.4, .2, .2)];
}
