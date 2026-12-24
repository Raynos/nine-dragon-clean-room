// What stands in the scrap yard: the hill with the blocks that lead up it and a flywheel on top, the dealer's tram, the crane and the press as far as they stand still (claw.ts), bales, sorted heaps, huts for
// the dogs, and drums of fire at the city's stair and up on the first gallery. No lantern: the light is fire, and what falls out of the tower's windows.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import { drum, heap } from '../the-arches/scrap';
import { rail, railSolids, RINGS } from '../tower-rail';
import { BALES, BLOCKS, CRANE, DRUMS, GALLERY, HEAPS, HILL, HUTS, PRESS, RING, SLAB, steps, TRAM, Y } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, RUST: Paint = { scan: 'metal-flaking', tint: [1, .5, .26], wet: .4, grime: .8 }, OCHRE: Paint = { scan: 'metal-flaking', tint: [1.35, .78, .2], wet: .3, grime: .8 }, STEEL: Paint = { scan: 'metal-sheet', tint: [.8, .84, .9], metal: .6, wet: .6, grime: .6 };
const EARTH: Paint = { scan: 'concrete-dark', tint: [1.3, 1, .78], wet: .5, grime: .7 }, WOOD: Paint = { scan: 'wood-planks', tint: [1.2, .86, .56], wet: .3, grime: .6 }, CAST: Paint = { scan: 'metal-flaking', tint: [.62, .5, .44], wet: .5, grime: .6 }, BLACK: Paint = { scan: 'plain', tint: [.03, .028, .03], wet: .4 };
/** old paint: what the things were before */ const PAINTS: readonly Paint[] = ([[1.1, .2, .13], [.18, .52, .5], [1.25, .85, .22], [.3, .42, .72], [.9, .86, .76], [.32, .5, .26]] as const).map((tint) => ({ scan: 'metal-flaking', tint, wet: .4, grime: .8 }));
const GLASS: Paint = { scan: 'plain', tint: [1, .6, .26], glow: .26 }, GLOW: Paint = { scan: 'plain', tint: [1, .3, .05], glow: .8 }, FIRE = [1, .42, .14] as const, RAD = Math.PI / 180, STEPS = steps(), /** degrees: the flywheel stands over from where one comes up */ WHEEL = 43;

/** One block of the way up, from the ground to its top: pressed bales below, and on top something flat enough to stand on: a bale, a cabinet, a car door over tyres, a boiler's lid */
function block(s: Shape, top: number, k: number): void {
  const h = 1.12, r = dice(400 + k * 13), n = Math.max(1, Math.round(top / .9)), last = top - .9;
  for (let j = 0; j + 1 < n; j++) { const a = last * j / (n - 1), b = last * (j + 1) / (n - 1), off = (r() - .5) * .14, q = h - .04 - r() * .08, paint = r() < .42 ? RUST : r() < .5 ? IRON : PAINTS[Math.floor(r() * PAINTS.length)]!; s.box([-q + off, a, -q], [q + off, b - .03, q], paint, { bevel: .07 }); for (const x of [-.55, .5]) s.box([x + off - .03, a, -q - .014], [x + off + .03, b, q + .014], IRON); }
  const a = Math.max(0, last), what = k % 4;
  if (what === 0) { s.box([-h, a, -h], [h, top, h], RUST, { bevel: .06 }); for (const x of [-.6, .55]) s.box([x - .03, a, -h - .014], [x + .03, top + .012, h + .014], IRON); }
  else if (what === 1) { s.box([-h, a, -h], [h, top, h], PAINTS[k % PAINTS.length]!, { bevel: .03 }); for (let i = 0; i < 3; i++) { s.box([-h - .012, a + .06 + i * .28, -h + .1], [-h, a + .3 + i * .28, h - .1], IRON); s.tube([[-h - .05, a + .18 + i * .28, -.16], [-h - .05, a + .18 + i * .28, .16]], .018, STEEL, 5); } }
  else if (what === 2) { for (const x of [-.55, .55]) for (const z of [-.55, .55]) for (let i = 0; i < 3; i++) turned(s, [x, a + i * .26, z], [[.24, 0], [.5, .02], [.54, .13], [.5, .24], [.24, .26]], BLACK, 14); s.box([-h, top - .1, -h], [h, top, h], PAINTS[(k + 2) % PAINTS.length]!, { bevel: .03 }); }
  else { turned(s, [0, a, 0], [[h, 0], [h, .8], [h - .06, .9], [0, .9]], CAST, 22); for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; s.at([Math.sin(q) * (h - .14), top - .01, Math.cos(q) * (h - .14)], 0, () => s.box([-.04, 0, -.04], [.04, .035, .04], IRON)); } for (const x of [-.9, .9]) for (const z of [-.9, .9]) s.box([x - .2, a, z - .2], [x + .2, top - .02, z + .2], RUST, { bevel: .03 }); }
  for (let i = 0; i < 7; i++) { const y = .15 + r() * Math.max(.1, top - .5), e = r() < .5 ? -1 : 1, q = (r() - .5) * 1.8, p = r() < .4 ? OCHRE : r() < .5 ? STEEL : IRON; s.tube(r() < .5 ? [[q, y, e * (h - .12)], [q + .1, y + .1, e * (h + .2)]] : [[e * (h - .12), y, q], [e * (h + .2), y + .07, q + .12]], .025 + r() * .025, p, 5, true); }
}
/** a flywheel that stands on its rim */
function flywheel(s: Shape, r: number): void {
  const at = (a: number, k: number, z = 0): V3 => [Math.sin(a) * k, Math.cos(a) * k, z], rim = Array.from({ length: 33 }, (_, i) => at(i / 32 * 6.283, r * .92)); s.tube(rim, r * .09, CAST, 8); for (const z of [-.1, .1]) s.tube(rim.map(([x, y]): V3 => [x, y, z]), r * .055, RUST, 6); s.tube([[0, 0, -.24], [0, 0, .24]], r * .2, CAST, 16, true); s.tube([[0, 0, -.5], [0, 0, .5]], r * .08, STEEL, 12, true); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 6.283; s.tube([at(a, r * .16), at(a, r * .9)], r * .07, CAST, 7, true); }
}
function hill(s: Shape): void {
  const { x, z, r, high, top, plate } = HILL, d = dice(1188), out = (y: number): number => r * (1 - y / (high + 1.6));
  s.at([x, Y, z], 0, () => {
    turned(s, [0, 0, 0], [[r + .5, 0], ...Array.from({ length: 9 }, (_, i): readonly [number, number] => { const y = .4 + i * (high - .6) / 8; return [out(y) * (.94 + (i % 2) * .1), y]; }), [plate * .8, high]], { ...RUST, tint: [.62, .34, .2] }, 17);
    for (let i = 0; i < 330; i++) {
      const y = high * d() ** 1.25, a = d() * 6.283, q = out(y) * (.93 + d() * .16), px = Math.sin(a) * q, pz = Math.cos(a) * q, big = .35 + d() * .75, p = [RUST, IRON, STEEL, OCHRE, ...PAINTS][Math.floor(d() ** 1.4 * 10)]!, kind = d();
      if (kind < .36) { const b = a + (d() - .5) * 2.6; s.tube([[px, y, pz], [px + Math.sin(b) * big * 1.5, Math.max(.05, y + (d() - .62) * big * 1.4), pz + Math.cos(b) * big * 1.5]], .03 + d() * .06, p, 7, true); }
      else if (kind < .82) s.at([px, y, pz], d() * 360, () => { const w = big * (.35 + d() * .4), h = .03 + d() * .16; s.box([-w, -h, -w * .7], [w, h, w * .7], p, { bevel: .012 }); });
      else if (kind < .92) turned(s, [px, y - .1, pz], [[.2, 0], [.36, .02], [.4, .1], [.36, .19], [.2, .2]], BLACK, 11);
      else s.at([px, y, pz], a * 57.3, () => s.tube(Array.from({ length: 13 }, (_, j): V3 => [Math.sin(j / 12 * 6.283) * big * .42, Math.cos(j / 12 * 6.283) * big * .42 + .1, .12]), .035, p, 6));
    }
    // the top: a plate of iron, and behind him the flywheel as high as two men, wedged between beams
    turned(s, [0, high - .5, 0], [[plate + .1, 0], [plate + .1, top - high + .46], [plate, top - high + .5], [0, top - high + .5]], RUST, 20); s.at([0, top, 0], WHEEL, () => { s.at([0, 1.5, plate + .35], 0, () => flywheel(s, 1.75)); for (const e of [-1, 1]) s.tube([[e * 1.3, -1.4, plate + .1], [e * .5, 2.1, plate + .72]], .07, OCHRE, 7, true); });
  });
  // baskets of fire that somebody has hung out over its slope, away from the blocks
  for (const [deg, y, far] of TORCHES) { const q = deg * RAD, r0 = r * (1 - y / (high + 1.6)) * .8, to = r0 + far; s.at([x + Math.sin(q) * to, Y + y, z + Math.cos(q) * to], deg, () => { s.tube([[0, -.1, -far], [0, .34, -.12]], .05, IRON, 6, true); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; s.tube([[Math.sin(a) * .12, .3, Math.cos(a) * .12], [Math.sin(a) * .26, .72, Math.cos(a) * .26]], .016, IRON, 4); } for (const [h, w] of [[.32, .13], [.7, .27]] as const) s.tube(Array.from({ length: 11 }, (_, i): V3 => [Math.sin(i / 10 * 6.283) * w, h, Math.cos(i / 10 * 6.283) * w]), .018, IRON, 4); for (let i = 0; i < 9; i++) { const a = d() * 6.283, k = d() * .15, g = .05 + d() * .05; s.at([Math.sin(a) * k, .36 + d() * .34, Math.cos(a) * k], d() * 360, () => s.box([-g, 0, -g], [g, g * 1.5, g], d() < .75 ? GLOW : BLACK)); } s.lamp({ at: [0, 1, .5], colour: FIRE, power: 30, reach: 10, kind: 'lamp' }); }); }
  for (const [k, q] of STEPS.entries()) s.at([q.x, Y, q.z], q.turn, () => block(s, q.top, k));
}
/** the last tram of its line: red below, cream above, its windows lit by a stove; a board, a stage before its door, his scales */
function tram(s: Shape): void {
  const { wide: w, long: l, high: h } = TRAM, red = PAINTS[0]!, cream = PAINTS[4]!;
  for (const z of [-l + 1.3, l - 1.3]) { s.box([-w + .16, .16, z - .8], [w - .16, .44, z + .8], IRON, { bevel: .03 }); for (const x of [-w + .2, w - .2]) for (const e of [-.5, .5]) s.tube([[x - .06, .3, z + e], [x + .06, .3, z + e]], .3, CAST, 14, true); }
  s.box([-w, .46, -l], [w, 1.3, l], red, { bevel: .05 }); s.box([-w + .02, 1.3, -l + .02], [w - .02, 2.16, l - .02], BLACK); s.box([-w, 2.14, -l], [w, 2.5, l], cream, { bevel: .05 }); s.box([-w - .06, 2.48, -l - .06], [w + .06, 2.6, l + .06], IRON, { bevel: .03 }); s.box([-w * .62, 2.6, -l + .5], [w * .62, h, l - .5], cream, { bevel: .06 }); s.box([-w - .012, 1.2, -l + .04], [w + .012, 1.27, l - .04], OCHRE);
  const n = 7, step = 2 * l / n; for (let i = 0; i <= n; i++) for (const e of [-1, 1]) s.box([e * w - .05, 1.28, Math.max(-l, -l + i * step - .06)], [e * w + .05, 2.16, Math.min(l, -l + i * step + .06)], cream);
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) if (!(e > 0 && i === 3)) s.box([e * w - (e > 0 ? .02 : .005), 1.34, -l + i * step + .1], [e * w + (e > 0 ? .005 : .02), 2.1, -l + (i + 1) * step - .1], i % 3 === 1 ? { ...GLASS, glow: .12 } : GLASS); for (const e of [-1, 1]) { s.box([-w + .16, 1.34, e * l - .01], [w - .16, 2.1, e * l + .012], { ...GLASS, glow: .18 }); s.tube([[0, .95, e * l], [0, .95, e * (l + .1)]], .17, CAST, 14, true); }
  // the door in its middle, slid open, and light in it; two steps
  s.box([w - .04, .5, -.5], [w + .02, 2.14, .5], { ...GLASS, glow: .34 }); s.box([w + .02, .5, -1.26], [w + .07, 2.14, -.42], red, { bevel: .02 }); s.box([w, 0, -.62], [w + .36, .24, .62], WOOD, { bevel: .015 }); s.lamp({ at: [w + 1.1, 1.8, 0], colour: FIRE, power: 34, reach: 9, kind: 'lamp' });
  // its pole lies on the roof; a stove pipe; a tin roof on sticks over the scales
  s.tube([[0, h, 1.4], [.1, h + .55, -.8], [.2, h + .14, -l - .5]], .035, IRON, 6, true); s.tube([[-.5, h - .1, 2.4], [-.5, h + 1.1, 2.4]], .11, IRON, 10, true); turned(s, [-.5, h + 1.16, 2.4], [[.24, 0], [0, .16]], RUST, 12);
  s.at([w + 1.35, 0, 2.6], 90, () => { s.box([-.62, 0, -.5], [.62, .14, .5], CAST, { bevel: .03 }); s.box([-.5, .14, -.38], [.5, .19, .38], STEEL, { bevel: .01 }); s.box([-.06, .1, -.62], [.06, 1.3, -.5], CAST, { bevel: .02 }); s.tube([[-.1, 1.34, -.56], [.75, 1.34, -.56]], .025, STEEL, 6, true); s.tube([[.52, 1.22, -.56], [.52, 1.4, -.56]], .07, CAST, 10, true); turned(s, [-.1, 1.2, -.56], [[.12, 0], [.12, .1], [0, .1]], CAST, 12); });
}
/** a lattice of four posts, half as wide as `w`, from y to y */
function lattice(s: Shape, w: number, y0: number, y1: number, step: number, paint: Paint): void {
  for (const x of [-w, w]) for (const z of [-w, w]) s.box([x - .07, y0, z - .07], [x + .07, y1, z + .07], paint); const n = Math.round((y1 - y0) / step);
  for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, e = i % 2 ? 1 : -1; for (const k of [-w, w]) { s.tube([[-w * e, a, k], [w * e, b, k]], .035, paint, 4); s.tube([[k, a, -w * e], [k, b, w * e]], .035, paint, 4); if (i) { s.box([-w, a - .04, k - .04], [w, a + .04, k + .04], paint, { skip: 'xX' }); s.box([k - .04, a - .04, -w], [k + .04, a + .04, w], paint, { skip: 'zZ' }); } } }
}
function press(s: Shape): void {
  const { half: w, high: h } = PRESS; s.box([-w, 0, -w], [w, .5, w], CAST, { bevel: .05 }); for (const x of [-w + .16, w - .16]) for (const z of [-w + .16, w - .16]) { s.box([x - .15, .5, z - .15], [x + .15, h, z + .15], RUST, { bevel: .03 }); s.box([x - .2, .5, z - .2], [x + .2, .72, z + .2], IRON, { bevel: .02 }); }
  s.box([-w - .06, h, -w - .06], [w + .06, h + .5, w + .06], OCHRE, { bevel: .05 }); for (let i = -5; i <= 5; i++) s.quad([-w - .068, h + .08, i * .26 + .1], [-w - .068, h + .08, i * .26 + .2], [-w - .068, h + .42, i * .26 + .1], [-w - .068, h + .42, i * .26], BLACK);
  s.tube([[0, h + .4, 0], [0, h + 1.5, 0]], .34, IRON, 16, true); s.tube([[.3, h + 1.2, 0], [w + .3, h + 1.2, .4], [w + .3, .3, .6]], .05, IRON, 7); s.box([w + .02, 0, .1], [w + .7, 1.2, 1.1], PAINTS[1]!, { bevel: .03 }); s.box([w + .1, 1.2, .3], [w + .6, 1.24, .9], STEEL); s.lamp({ at: [-w - .8, 1.6, 0], colour: FIRE, power: 16, reach: 7, kind: 'lamp' });
}
function hut(s: Shape, n: number): void {
  s.box([-.62, 0, -.8], [.62, .08, .8], WOOD); for (const e of [-1, 1]) s.box([e * .6 - .03, .08, -.78], [e * .6 + .03, .82, .78], PAINTS[(n + 2) % PAINTS.length]!); s.box([-.6, .08, -.78], [.6, .9, -.73], WOOD); for (const e of [-1, 1]) s.box([e * .42 - .18, .08, .72], [e * .42 + .18, .9, .77], WOOD);
  s.quad([-.8, .74, .95], [0, 1.22, .95], [0, 1.22, -.9], [-.8, .74, -.9], STEEL); s.quad([0, 1.22, .95], [.8, .74, .95], [.8, .74, -.9], [0, 1.22, -.9], STEEL); s.tube([[.5, .1, .9], [.7, .04, 1.4], [.3, .03, 1.8]], .02, IRON, 5); turned(s, [-.5, 0, 1.2], [[.12, 0], [.2, .1], [.17, .1], [.1, .03], [0, .03]], STEEL, 12);
}
/** a basket of iron straps with coke in it, for the gallery */
function basket(s: Shape, seed: number): void {
  const r = dice(seed); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; s.tube([[Math.cos(a) * .2, .5, Math.sin(a) * .2], [Math.cos(a) * .34, 1.02, Math.sin(a) * .34]], .016, IRON, 4); } for (const [y, w] of [[.52, .21], [.78, .28], [1.02, .35]] as const) s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.cos(i / 12 * 6.283) * w, y, Math.sin(i / 12 * 6.283) * w]), .018, IRON, 4);
  for (let k = 0; k < 3; k++) { const a = k * 2.09 + .4; s.tube([[Math.cos(a) * .36, 0, Math.sin(a) * .36], [Math.cos(a) * .18, .52, Math.sin(a) * .18]], .022, IRON, 5); } for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * .22, y = .56 + r() * .42, q = .05 + r() * .06; s.at([Math.cos(a) * d, y, Math.sin(a) * d], r() * 360, () => s.box([-q, 0, -q], [q, q * 1.4, q], r() < .7 ? GLOW : BLACK)); } s.lamp({ at: [0, 1.5, 0], colour: FIRE, power: 34, reach: 11, kind: 'lamp' });
}
/** fire on the hill: degrees, m over the yard, how far out of the slope */ const TORCHES: readonly (readonly [deg: number, y: number, far: number])[] = [[-88, 3.4, 1.3], [-116, 6.2, 1.1], [-40, 6.6, 1], [22, 7.2, .9], [80, 8.7, .8]];
/** where a basket of fire stands up there */ const UP: readonly (readonly [x: number, z: number])[] = [[-146.6, 128.4], [-145.5, 113.3]];
export function own(b: Block): void {
  const s = b.walls, d = dice(1189), [x0, x1, z0, z1] = SLAB, n = 8;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, e = z0 + (z1 - z0) * j / n, f = z0 + (z1 - z0) * (j + 1) / n, k = .8 + d() * .32; s.quad([a, Y, f], [c, Y, f], [c, Y, e], [a, Y, e], { ...EARTH, tint: [1.3 * k, k, .78 * k] }, { normal: [0, 1, 0], uv: [[a, f], [c, f], [c, e], [a, e]] }); }
  s.box([x0, Y - .23, z0 - .02], [x1, Y - .01, z0], EARTH); s.box([x0, Y - .23, z1], [x1, Y - .01, z1 + .02], EARTH); s.box([x0 - .02, Y - .23, z0], [x0, Y - .01, z1], EARTH); s.box([x1, Y - .23, z0], [x1 + .02, Y - .01, z1], EARTH);
  hill(s); s.at([TRAM.x, Y, TRAM.z], TRAM.turn, () => tram(s));
  // the crane's mast, its foot, the ladder up it and the ropes that hold it (its arm turns: claw.ts)
  s.at([CRANE.x, Y, CRANE.z], 0, () => { s.box([-1.1, -.1, -1.1], [1.1, .4, 1.1], CAST, { bevel: .05, skip: 'y' }); lattice(s, CRANE.half - .1, .4, CRANE.high, 1.5, OCHRE); for (let y = .7; y < CRANE.high; y += .4) s.tube([[-.24, y, CRANE.half], [.24, y, CRANE.half]], .016, IRON, 4); for (const x of [-.24, .24]) s.tube([[x, .4, CRANE.half], [x, CRANE.high, CRANE.half]], .022, IRON, 5); });
  s.at([PRESS.x, Y, PRESS.z], 0, () => press(s));
  for (const [i, [x, z, hx, hz, top, turn]] of BALES.entries()) s.at([x, Y, z], turn, () => { const m = Math.max(1, Math.round(top / .95)); for (let j = 0; j < m; j++) { const a = top * j / m, c = top * (j + 1) / m; s.box([-hx, a, -hz], [hx, c - .02, hz], (i + j) % 3 ? RUST : PAINTS[(i + j) % PAINTS.length]!, { bevel: .06 }); for (const q of [-hx * .5, hx * .5]) s.box([q - .03, a, -hz - .012], [q + .03, c, hz + .012], IRON); } });
  for (const [i, [x, z, r, high, of]] of HEAPS.entries()) heap(s, { x, z, r, high, of, seed: 50 + i }, Y); for (const [i, at] of DRUMS.entries()) drum(s, at, 80 + i, at[0] > SLAB[1] || at[1] > SLAB[3] ? Y - .22 : Y); for (const [i, [x, z, turn]] of HUTS.entries()) s.at([x, Y - .22, z], turn, () => hut(s, i)); for (const [i, [x, z]] of UP.entries()) s.at([x, GALLERY.y + .01, z], i * 50, () => basket(s, 90 + i)); rail(s, RINGS[GALLERY.y]);
  for (let i = 0; i < 90; i++) { const a = d() * 6.283, q = 7.6 + d() * (RING.r - 12), x = RING.x + Math.sin(a) * q, z = RING.z + Math.cos(a) * q, w = .05 + d() * .2; if (x < x0 + .4 || x > x1 - .4 || z < z0 + .4 || z > z1 - .4) continue; s.at([x, Y - .012, z], d() * 360, () => s.box([-w, 0, -w * .4], [w, .025 + d() * .03, w * .4], [RUST, IRON, STEEL, OCHRE][Math.floor(d() * 4)]!, { bevel: .008, skip: 'y' })); }
}
const BLOCKSIZE = BLOCKS.half, box = (x: number, z: number, hx: number, hz: number, y0: number, y1: number, turn = 0): Solid => ({ tone: 'wall', x, y: Y + (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, ...(turn ? { rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) } } : {}) });
/** a place in a turned thing's own frame */ const from = (x: number, z: number, turn: number, a: number, b: number): readonly [number, number] => { const c = Math.cos(turn * RAD), n = Math.sin(turn * RAD); return [x + a * c + b * n, z - a * n + b * c]; };
export const solids = (): Solid[] => [
  // the hill in rings, each a little lower than the block beside it, so that nobody slides off its slope
  ...Array.from({ length: 6 }, (_, j) => { const y = HILL.high * (j + 1) / 6, out = HILL.r * (1 - HILL.high * j / 6 / (HILL.high + 1.6)) * .92; return [0, 45].map((t) => box(HILL.x, HILL.z, out * .82, out * .82, 0, y - .3, t)); }).flat(), ...[0, 45].map((t) => box(HILL.x, HILL.z, HILL.plate * .9, HILL.plate * .9, HILL.high - 1, HILL.top, t)), box(HILL.x + Math.sin(WHEEL * RAD) * (HILL.plate + .4), HILL.z + Math.cos(WHEEL * RAD) * (HILL.plate + .4), 1.7, .3, HILL.top - 1, HILL.top + 3.2, WHEEL),
  ...STEPS.map((q) => box(q.x, q.z, BLOCKSIZE, BLOCKSIZE, 0, q.top, q.turn)), box(TRAM.x, TRAM.z, TRAM.wide, TRAM.long, 0, TRAM.high, TRAM.turn), (() => { const [x, z] = from(TRAM.x, TRAM.z, TRAM.turn, TRAM.wide + 1.35, 2.6); return box(x, z, .5, .62, 0, 1.3, TRAM.turn); })(),
  box(CRANE.x, CRANE.z, 1.1, 1.1, 0, .4), box(CRANE.x, CRANE.z, CRANE.half, CRANE.half, .4, CRANE.high), box(PRESS.x, PRESS.z, PRESS.half + .05, PRESS.half + .05, 0, PRESS.high + .5), box(PRESS.x + PRESS.half + .36, PRESS.z + .6, .34, .5, 0, 1.24),
  ...BALES.map(([x, z, hx, hz, top, turn]) => box(x, z, hx, hz, 0, top, turn)), ...HEAPS.flatMap(([x, z, r, high]) => [box(x, z, r * .62, r * .62, 0, high * .45), box(x, z, r * .36, r * .36, 0, high * .85, 45)]), ...DRUMS.map(([x, z]) => box(x, z, .3, .3, -.22, 1)), ...HUTS.map(([x, z, turn]) => box(x, z, .7, .85, -.22, .95, turn)), ...UP.map(([x, z]): Solid => ({ ...box(x, z, .32, .32, 0, 1.02), y: GALLERY.y + .52 })), ...railSolids(RINGS[GALLERY.y]),
];
