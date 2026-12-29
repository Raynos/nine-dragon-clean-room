// What stands at the slag heap: the heap itself, which glows in its cracks; the crane that tips over it, as far as it stands still (its ladle and what it pours: pour.ts); scrap in bales to climb;
// pots on wheels, still red; baskets of fire; and the Stoker's furnace with the doors he burns in it. No lantern anywhere: all the light here is fire.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { grown, solids as corners } from './grown';
import { BASKETS, CINDERS, CRANE, DOOR, FURNACE, HEAP, POTS, SCRAP, TANK, Y } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, RUST: Paint = { scan: 'metal-flaking', tint: [1, .5, .26], wet: .4, grime: .8 }, OCHRE: Paint = { scan: 'metal-flaking', tint: [1.35, .78, .2], wet: .3, grime: .8 };
const WOOD: Paint = { scan: 'wood-planks', tint: [1.2, .86, .56], wet: .3, grime: .6 }, BRICK: Paint = { scan: 'paving-blocks', tint: [1, .5, .34], wet: .3, grime: .8 }, CINDER: Paint = { scan: 'concrete-dark', tint: [1.5, 1.2, 1.02], wet: .45, grime: .5 }, CRUST: Paint = { scan: 'concrete-dark', tint: [.62, .5, .46], wet: .15, grime: .9 };
const GLOW: Paint = { scan: 'plain', tint: [1, .3, .05], glow: .8 }, EMBER: Paint = { scan: 'plain', tint: [.9, .16, .02], glow: .42 }, COAL: Paint = { scan: 'plain', tint: [1, .13, .02], glow: .16 }, WHITE: Paint = { scan: 'plain', tint: [1, .62, .22], glow: 1 }, GLASS: Paint = { scan: 'plain', tint: [1, .72, .36], glow: .6 }, FIRE = [1, .42, .14] as const;

/** how far the heap's skin lies from its middle there, and how high: a cone that has slipped here and there */
const lump = (a: number, k: number): number => 1 + .1 * Math.sin(a * 3 + k * 4) + .06 * Math.sin(a * 7 - k * 9) + .035 * Math.sin(a * 13 + k * 21);
export function heapAt(a: number, k: number): V3 { const { x, z, r, high, bowl } = HEAP, out = (bowl + (r - bowl) * (1 - k) ** 1.15) * lump(a, k); return [x + Math.sin(a) * out, Y + high * k - .04, z + Math.cos(a) * out]; }
/** where the red still runs down it: an angle at the top, how far it wanders, how far down it gets (1: to the foot), how wide it begins (m) */
const RUNS: readonly (readonly [number, number, number, number])[] = [[-2.5, .5, 1, .5], [-1.75, -.35, .92, .62], [-1.2, .3, .55, .34], [-.55, .42, 1, .52], [.15, -.3, .7, .4], [.8, .4, .95, .56], [1.5, -.45, .6, .36], [2.2, .3, 1, .5], [2.9, -.3, .8, .42]];
// One cold shoulder of the heap split off into the north-west corner.
// Keep these clinker pieces within the foot of the same low body and
// out of the ladle's hot runs. They do not consume its random stream.
export function clinker(s: Shape): void {
  const base = HEAP.z - HEAP.r * .9;
  s.at([HEAP.x - 1.56, Y, base], 0, () => {
    const seam = (a: number, b: number, z: number, high: number, wall: Paint) => {
      const end = z + .135, ridge = high * .76;
      s.quad([b, 0, z], [a, 0, end], [a + .022, ridge, end], [b - .081, high, z + .052], wall);
      s.quad([a, 0, end], [a, 0, 1.62], [a + .069, high, 1.37], [a + .022, ridge, end], CINDER);
      s.quad([b, 0, 1.64], [b, 0, z], [b - .081, high, z + .052], [b - .094, ridge, 1.545], CINDER);
      s.quad([a + .022, ridge, end], [a + .069, high, 1.37], [b - .094, ridge, 1.545], [b - .081, high, z + .052], wall);
    };
    seam(-.64, .041, .004, .714, CINDER);
    seam(-.021, .729, .062, .668, CRUST);
    seam(.66, 1.184, .118, .536, CINDER);
    s.box([-.412, .518, .381], [.084, .827, 1.26], CRUST, { bevel: .085, skip: 'y' });
    s.box([.47, .46, .41], [.927, .703, 1.272], CINDER, { bevel: .064, skip: 'y' });
  });
}
function heap(s: Shape): void {
  clinker(s);
  const N = 66, M = 22, r = dice(77), rough = Array.from({ length: N * (M + 1) }, () => (r() - .5) * .34);
  /** its skin, broken: every corner stands a little out or in */
  const skin = (i: number, j: number): V3 => { const a = (i + (j % 2) * .5) / N * Math.PI * 2, k = j / M, [x, y, z] = heapAt(a, k), q = rough[j * N + (i % N)]! * (j === M ? .3 : 1); return [x + Math.sin(a) * q, y + (j && j < M ? q * .5 : 0), z + Math.cos(a) * q]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = r(), k = .75 + q * .5, warm = j / M; s.quad(skin(i, j), skin(i + 1, j), skin(i + 1, j + 1), skin(i, j + 1), { ...CRUST, tint: [(.42 + warm * .22) * k, (.36 + warm * .06) * k, .36 * k] }); }
  // what runs, in three strips: dark red at its edges and white in the middle, thinner and darker the further it gets
  for (const [from, wander, down, wide] of RUNS) {
    const n = 26, way = (e: number): readonly [number, number] => [from + wander * e + .1 * Math.sin(e * 9 + from * 5), 1 - e * down]; let was: V3[] | null = null;
    for (let i = 0; i <= n; i++) {
      const e = i / n, [a, k] = way(e), [x, y, z] = heapAt(a, k), w = wide * (1 - .62 * e) * (.82 + .3 * Math.sin(i * 1.7 + from * 9)), sx = Math.cos(a), sz = -Math.sin(a), out = .2 + .05 * Math.sin(i * 2.3), at = (q: number, o: number): V3 => [x + sx * q + Math.sin(a) * o, y + .06, z + sz * q + Math.cos(a) * o];
      const now = [at(-w * .5, out - .12), at(-w * .2, out), at(w * .2, out), at(w * .5, out - .12)]; if (was) for (let q = 0; q < 3; q++) s.quad(now[q]!, now[q + 1]!, was[q + 1]!, was[q]!, q === 1 && e < .8 ? { ...GLOW, tint: [1, .34 - .2 * e, .07 - .05 * e], glow: .85 - .6 * e } : { ...EMBER, glow: .34 - .22 * e }); was = now;
    }
  }
  // what was tipped last lies in the hollow; lumps have rolled down to the foot, some of them still red
  const { x, z, r: far, high, bowl } = HEAP; s.tube([[x, Y + high - .6, z], [x, Y + high - .12, z]], bowl * 1.02, WHITE, 16, true);
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = far * (.96 + r() * r() * .4), q = .05 + r() * r() * .26; s.at([x + Math.sin(a) * d, Y - .03, z + Math.cos(a) * d], r() * 360, () => s.box([-q, 0, -q * .8], [q, q * 1.1, q * .8], r() < .16 ? COAL : CRUST, { bevel: q * .35, skip: 'y' })); }
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, k = r() * .85, [px, py, pz] = heapAt(a, k), q = .1 + r() * .26; s.at([px, py - .06, pz], r() * 360, () => s.box([-q, 0, -q], [q, q * 1.2, q * .8], r() < .1 ? COAL : CRUST, { bevel: q * .35 })); }
  // its light: low at the foot on every side, and the great one on top. (The top one is the first of the list: it swells as the ladle tips, pour.ts)
  for (const [a, up] of [[-1.9, 1.7], [-.6, 1.7], [.6, 1.7], [1.9, 1.7], [3.1, 1.7]] as const) s.lamp({ at: [x + Math.sin(a) * (far + 1.6), Y + up, z + Math.cos(a) * (far + 1.6)], colour: FIRE, power: 24, reach: 13, kind: 'lamp' });
}
/** a lattice between four posts, `w` half as wide, from y to y */
function lattice(s: Shape, w: number, y0: number, y1: number, step: number, paint: Paint): void {
  for (const x of [-w, w]) for (const z of [-w, w]) s.box([x - .07, y0, z - .07], [x + .07, y1, z + .07], paint);
  const n = Math.round((y1 - y0) / step); for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, e = i % 2 ? 1 : -1; for (const k of [-w, w]) { s.tube([[-w * e, a, k], [w * e, b, k]], .035, paint, 4); s.tube([[k, a, -w * e], [k, b, w * e]], .035, paint, 4); } if (i) for (const k of [-w, w]) { s.box([-w, a - .04, k - .04], [w, a + .04, k + .04], paint, { skip: 'xX' }); s.box([k - .04, a - .04, -w], [k + .04, a + .04, w], paint, { skip: 'zZ' }); } }
}
/** how the arm lies: its turn (0 along +z), and how far it is from the tower to the heap's middle */
export const ARM = { turn: Math.atan2(HEAP.x - CRANE.x, HEAP.z - CRANE.z) * 180 / Math.PI, long: Math.hypot(HEAP.x - CRANE.x, HEAP.z - CRANE.z) } as const;
function crane(s: Shape): void {
  const { x, z, half: w, high: H, over } = CRANE, far = ARM.long + over;
  s.at([x, Y, z], ARM.turn, () => {
    s.box([-1.5, -.1, -1.5], [1.5, .35, 1.5], CINDER, { bevel: .05, skip: 'y' }); lattice(s, w, .3, H, 2.05, OCHRE);
    // the cab under the arm, with its light on; the arm out over the heap, the short one back with its weights
    s.box([-1.05, H, -1.05], [1.05, H + .3, 1.05], IRON, { bevel: .03 }); s.box([-.95, H - 2.4, w + .1], [.95, H - .2, w + 1.7], RUST, { bevel: .05 }); s.box([-.75, H - 1.5, w + 1.69], [.75, H - .55, w + 1.73], GLASS); for (const e of [-1, 1]) s.box([e * .95 - .02, H - 1.5, w + .5], [e * .95 + .02, H - .6, w + 1.5], GLASS);
    const y = H + .3, top = y + 1.25; for (const e of [-.55, .55]) s.box([e - .06, y, -5], [e + .06, y + .12, far], OCHRE); s.box([-.05, top, -4.6], [.05, top + .1, far - .4], OCHRE);
    const n = 13; for (let i = 0; i < n; i++) { const a = -4.6 + (far + 4.2) * i / n, b = -4.6 + (far + 4.2) * (i + 1) / n; for (const e of [-.55, .55]) s.tube([[e, y + .1, a], [0, top, (a + b) / 2], [e, y + .1, b]], .032, OCHRE, 4); s.tube([[-.55, y + .06, a], [.55, y + .06, b]], .028, OCHRE, 4); }
    lattice(s, .32, H + .3, H + 5.2, 1.2, OCHRE); for (const [to, up] of [[far - 2.4, top], [-4.6, top]] as const) s.tube([[0, H + 5.2, 0], [0, up, to]], .035, IRON, 4);
    s.box([-.9, y - 1.6, -5.2], [.9, y + .5, -3.5], CINDER, { bevel: .05 });
    // the trolley over the heap; the ropes hang from it (pour.ts)
    s.box([-.7, y - .3, ARM.long - .7], [.7, y - .02, ARM.long + .7], IRON, { bevel: .03 });
  });
}
/** scrap pressed into a bale, tied twice: bars and plates look out of it */
function bale(s: Shape, hx: number, hz: number, y0: number, y1: number, seed: number): void {
  const r = dice(seed), n = Math.max(1, Math.round((y1 - y0) / .95)); for (let j = 0; j < n; j++) { const a = y0 + (y1 - y0) * j / n, b = y0 + (y1 - y0) * (j + 1) / n, off = (r() - .5) * .08; s.box([-hx + off, a, -hz], [hx + off, b - .02, hz], j % 2 ? RUST : { ...IRON, tint: [.7, .5, .4] }, { bevel: .06 }); for (const x of [-hx * .5, hx * .5]) s.box([x + off - .03, a, -hz - .012], [x + off + .03, b, hz + .012], IRON); }
  for (let i = 0; i < 9; i++) { const y = y0 + .1 + r() * (y1 - y0 - .25), e = r() < .5 ? -1 : 1, q = (r() - .5) * 1.6; s.tube(r() < .5 ? [[q * hx, y, e * (hz - .1)], [q * hx + .1, y + .08, e * (hz + .14)]] : [[e * (hx - .1), y, q * hz], [e * (hx + .14), y + .06, q * hz + .1]], .03, r() < .5 ? OCHRE : IRON, 5, true); }
}
/** a pot of slag on wheels, on its way to the crane */
function pot(s: Shape): void {
  s.box([-.55, .34, -.8], [.55, .44, .8], IRON, { bevel: .02 }); for (const x of [-.58, .58]) for (const z of [-.5, .5]) s.tube([[x - .05, .24, z], [x + .05, .24, z]], .24, RUST, 12, true);
  s.tube([[0, .44, 0], [0, .7, 0], [0, 1.24, 0]], .56, IRON, 14); s.tube([[0, 1.18, 0], [0, 1.28, 0]], .63, RUST, 14); s.tube([[0, .5, 0], [0, 1.2, 0]], .52, GLOW, 14, true); for (const e of [-.42, .42]) s.tube([[e, .42, -.8], [e, .98, -1.25]], .025, IRON, 5); s.tube([[-.42, .98, -1.25], [.42, .98, -1.25]], .025, IRON, 5, true); s.lamp({ at: [0, 1.6, 0], colour: FIRE, power: 28, reach: 9, kind: 'lamp' });
}
/** a basket of iron straps on three legs with coke burning in it */
function basket(s: Shape, seed: number): void {
  const r = dice(seed); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; s.tube([[Math.cos(a) * .2, .5, Math.sin(a) * .2], [Math.cos(a) * .34, 1.02, Math.sin(a) * .34]], .016, IRON, 4); } for (const [y, w] of [[.52, .21], [.78, .28], [1.02, .35]] as const) s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.cos(i / 12 * 6.283) * w, y, Math.sin(i / 12 * 6.283) * w]), .018, IRON, 4);
  for (let k = 0; k < 3; k++) { const a = k * 2.09 + .4; s.tube([[Math.cos(a) * .36, 0, Math.sin(a) * .36], [Math.cos(a) * .18, .52, Math.sin(a) * .18]], .022, IRON, 5); }
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * .22, y = .56 + r() * .42, q = .05 + r() * .06; s.at([Math.cos(a) * d, y, Math.sin(a) * d], r() * 360, () => s.box([-q, 0, -q], [q, q * 1.4, q], r() < .7 ? GLOW : CRUST)); }
  s.lamp({ at: [0, 1.5, 0], colour: FIRE, power: 40, reach: 11, kind: 'lamp' });
}
/** his furnace: brick, an iron mouth to the south with the fire in it, a long pipe; and doors that lean there, for it burns doors */
function furnace(s: Shape): void {
  const { wide: w, deep: d, high: h, pipe } = FURNACE; s.box([-w, -.1, -d], [w, h, d], BRICK, { bevel: .04 }); s.box([-w - .08, h, -d - .08], [w + .08, h + .14, d + .08], IRON, { bevel: .03 }); s.box([-.62, .42, -d - .04], [.62, 1.36, -d + .02], WHITE);
  for (const e of [-1, 1]) s.box([e * .72 - .12, .3, -d - .1], [e * .72 + .12, 1.5, -d + .02], IRON, { bevel: .02 }); s.box([-.84, 1.4, -d - .12], [.84, 1.6, -d + .02], IRON, { bevel: .02 }); s.box([-.84, .24, -d - .42], [.84, .42, -d], IRON, { bevel: .02 }); for (let k = -2; k <= 2; k++) s.tube([[k * .24, .42, -d - .06], [k * .24, 1.4, -d - .06]], .02, IRON, 4);
  s.tube([[.5, h, .3], [.5, h + 1.2, .3], [.5, pipe, .3]], .26, IRON, 12); s.tube([[.5, pipe - .1, .3], [.5, pipe + .2, .3]], .34, RUST, 12); s.tube([[.5, pipe + .02, .3], [.5, pipe + .16, .3]], .24, GLOW, 12, true); s.lamp({ at: [0, 1.1, -d - 1], colour: FIRE, power: 85, reach: 16, kind: 'lamp' }); s.lamp({ at: [.5, pipe + .9, .3], colour: FIRE, power: 30, reach: 10, kind: 'lamp' });
  const COLOURS: readonly (readonly [number, number, number])[] = [[.5, 1.1, .8], [1.4, .5, .32], [1.3, 1, .5], [.6, .8, 1.2], [1.1, .9, .7]];
  for (let k = 0; k < 5; k++) s.at([w + .34 + k * .1, 0, -.5 + k * .06], 90, () => { const lean = .16 + k * .055, paint: Paint = { ...WOOD, tint: COLOURS[k]! }; s.quad([-.45, 0, lean + .28], [.45, 0, lean + .28], [.45, 2, lean - .24], [-.45, 2, lean - .24], paint); s.quad([.45, 0, lean + .24], [-.45, 0, lean + .24], [-.45, 2, lean - .28], [.45, 2, lean - .28], paint); });
  // and one that did not quite fit
  s.at([.1, .5, -d - .5], 0, () => { s.quad([-.4, .28, -.5], [.4, .28, -.5], [.4, .5, .5], [-.4, .5, .5], { ...WOOD, tint: COLOURS[1]! }); s.quad([.4, .24, -.5], [-.4, .24, -.5], [-.4, .46, .5], [.4, .46, .5], { ...WOOD, tint: COLOURS[1]! }); });
}
export function own(b: Block): void {
  const s = b.walls, r = dice(1166);
  for (const [x0, x1, z0, z1] of CINDERS) { const n = Math.ceil((x1 - x0) / 4), m = Math.ceil((z1 - z0) / 4); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, e = z0 + (z1 - z0) * j / m, f = z0 + (z1 - z0) * (j + 1) / m, k = .9 + r() * .2; s.quad([a, Y, f], [c, Y, f], [c, Y, e], [a, Y, e], { ...CINDER, tint: [1.5 * k, 1.2 * k, 1.02 * k] }, { normal: [0, 1, 0], uv: [[a, f], [c, f], [c, e], [a, e]] }); } }
  // (first of all lamps the one over the hollow: pour.ts makes it swell)
  s.lamp({ at: [HEAP.x, Y + HEAP.high + 1.6, HEAP.z], colour: FIRE, power: 260, reach: 30, kind: 'lamp' }); heap(s); crane(s);
  for (const [i, [x, z, hx, hz, y0, y1, turn]] of SCRAP.entries()) s.at([x, Y, z], turn, () => bale(s, hx, hz, y0, y1, 300 + i)); for (const [x, z, turn] of POTS) s.at([x, Y, z], turn, () => pot(s)); for (const [i, [x, z]] of BASKETS.entries()) s.at([x, Y, z], i * 40, () => basket(s, 500 + i));
  s.at([FURNACE.x, Y, FURNACE.z], 0, () => furnace(s));
  // his tank: red, taller than a boy, on a square of iron, a wheel on top and the pump beside it
  s.at([TANK.x, Y, TANK.z], 0, () => { const { r: q, high: h } = TANK, red: Paint = { ...RUST, tint: [1.25, .22, .12], wet: .2 }; s.box([-.6, -.02, -.6], [.6, .08, .6], IRON, { bevel: .02 }); s.tube([[0, .08, 0], [0, h - .14, 0]], q, red, 18); s.tube([[0, h - .16, 0], [0, h - .02, 0]], q * .82, red, 18, true); s.tube([[0, h - .04, 0], [0, h + .16, 0]], .07, OCHRE, 8, true); for (const y of [.42, 1.22]) s.tube([[0, y - .03, 0], [0, y + .03, 0]], q + .012, IRON, 18);
    s.tube([[.78, 0, -.3], [.78, .95, -.3]], .055, IRON, 8, true); s.tube([[.78, .3, -.3], [0, .3, 0]], .03, IRON, 6); });
  // the door the shift comes out of: iron, a hand open, black behind it, a hood of tin over it
  s.at([DOOR.x, Y, DOOR.z], 180, () => { const { half: w, high: h } = DOOR; s.box([-w, 0, -.02], [w, h, .03], { ...IRON, tint: [.05, .04, .035] }); for (const e of [-1, 1]) s.box([e * w - .09, 0, -.02], [e * w + .09, h + .09, .16], RUST, { bevel: .02 }); s.box([-w - .09, h, -.02], [w + .09, h + .18, .16], RUST, { bevel: .02 }); s.box([-w - .3, h + .5, 0], [w + .3, h + .56, .95], IRON); s.at([w, 0, .1], -68, () => s.box([-2 * w, .03, -.03], [0, h - .04, .03], { ...RUST, tint: [.8, .3, .18] }, { bevel: .01 })); });
  // offcuts and rails about the ground, flat
  for (let i = 0; i < 40; i++) { const [x0, x1, z0, z1] = CINDERS[i % CINDERS.length]!, x = x0 + .5 + r() * (x1 - x0 - 1), z = z0 + .5 + r() * (z1 - z0 - 1); if (Math.hypot(x - HEAP.x, z - HEAP.z) < HEAP.r + .4) continue; s.at([x, Y - .02, z], r() * 360, () => { const q = .1 + r() * .35; s.box([-q, 0, -.04], [q, .05 + r() * .03, .04], r() < .5 ? RUST : IRON); }); }
  grown(b);
}
const RAD = Math.PI / 180, box = (x: number, z: number, hx: number, hz: number, y0: number, y1: number, turn = 0): Solid => ({ tone: 'wall', x, y: Y + (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, ...(turn ? { rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) } } : {}) });
export const solids = (): Solid[] => [
  // the heap in steps, each of them eight-sided: two boxes laid across each other
  ...Array.from({ length: 6 }, (_, j) => { const k = j / 6, out = HEAP.bowl + (HEAP.r - HEAP.bowl) * (1 - k) ** 1.15; return [0, 45].map((t) => box(HEAP.x, HEAP.z, out * .9, out * .9 * .43, 0, HEAP.high * (j + 1) / 6 - .5, t)).concat([90, 135].map((t) => box(HEAP.x, HEAP.z, out * .9, out * .9 * .43, 0, HEAP.high * (j + 1) / 6 - .5, t))); }).flat(),
  box(CRANE.x, CRANE.z, 1.5, 1.5, 0, .35, ARM.turn), box(CRANE.x, CRANE.z, CRANE.half + .08, CRANE.half + .08, .3, CRANE.high, ARM.turn), ...SCRAP.map(([x, z, hx, hz, y0, y1, turn]) => box(x, z, hx, hz, y0, y1, turn)), ...POTS.map(([x, z, turn]) => box(x, z, .62, .9, 0, 1.26, turn)), ...BASKETS.map(([x, z]) => box(x, z, .32, .32, 0, 1.02)),
  box(FURNACE.x, FURNACE.z, FURNACE.wide + .05, FURNACE.deep + .05, 0, FURNACE.high + .14), box(FURNACE.x + FURNACE.wide + .55, FURNACE.z - .4, .5, .5, 0, 2), box(TANK.x, TANK.z, TANK.r, TANK.r, 0, TANK.high),
  ...corners(),
];
