// The square's dragon, piece by piece: paper scales on hoops of cane, lit from inside, a head with a jaw that snaps, and what goes with it: the poles, the pearl it is after, a drum and two brasses.
// Each piece looks along +z, about its own middle; the head and the jaw about where the neck ends.
import * as THREE from 'three/webgpu';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { ball, cloth, plain, soft, turned } from '../../look/things/make';

/** pieces of its body, and m from one to the next */ export const RIBS = 26, RIB = .72;
const TAU = Math.PI * 2, GOLD = plain([1, .56, .12], { glow: .035, metal: .5, wet: .6 }), IVORY = plain([.95, .86, .66], { glow: .06 }), CANE: Paint = { scan: 'wood-planks', tint: [1.9, 1.5, .85], grime: .3, wet: .2 }, RED = plain([.62, .05, .03], { wet: .5 }), BRASS = plain([.8, .5, .16], { metal: 1, wet: .7 }), INK = plain([.02, .015, .015], { wet: .9 });
const lit = (tint: V3, glow: number): Paint => plain(tint, { glow }), FLAMES: readonly Paint[] = [lit([.95, .27, .04], .085), lit([1, .6, .12], .085), lit([.05, .5, .34], .06)];

/** how thick it is there, from the neck (0) to the tail (1) */ const thick = (v: number): number => (.36 + .06 * Math.sin(Math.min(1, v * 3) * Math.PI / 2)) * (1 - .62 * Math.max(0, (v - .55) / .45) ** 1.6);
/** a tongue of cloth: from its foot along `to`, `wide` at the foot, `bend` to the side of `off` */
function flame(s: Shape, foot: V3, to: V3, wide: V3, bend: V3, paint: Paint): void {
  cloth(s, (u, v) => { const w = (1 - v) ** .8 * (u - .5), b = v * v; return [0, 1, 2].map((i) => foot[i]! + to[i]! * v + wide[i]! * w + bend[i]! * b) as unknown as V3; }, 2, 4, paint);
}
function taper(s: Shape, line: readonly V3[], from: number, to: number, paint: Paint): void { for (let i = 0; i + 1 < line.length; i++) s.tube([line[i]!, line[i + 1]!], from + (to - from) * i / (line.length - 2 || 1), paint, 7, i === line.length - 2); }

/** One piece of the body: rows of scales, each tip over the next row, red on its back and gold at its belly; a hoop, a flame on its back and tassels along its sides */
function rib(n: number): Shape {
  const s = new Shape(), v = n / (RIBS - 1), R = thick(v), next = thick(Math.min(1, v + 1 / (RIBS - 1))), sides = 14, rows = 3, h = RIB / rows, at = (a: number, z: number, k = 1): V3 => { const r = (R + (next - R) * (.5 - z / RIB)) * k; return [Math.cos(a) * r, Math.sin(a) * r * 1.08, z]; };
  // (from the head to the tail it goes from crimson to gold)
  const paint = (a: number, odd: number): Paint => { const back = .5 + .5 * Math.sin(a), k = .55 + odd * .32, low = (1 - back) ** 2, g = .035 + .2 * v * v; return lit([k * (1 + low * .4), (g + low * .5) * k, (.02 + low * .1) * k], .03 + low * .1); };
  for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU; s.quad(at(a, -RIB / 2 - .06, .9), at(b, -RIB / 2 - .06, .9), at(b, RIB / 2 + .06, .9), at(a, RIB / 2 + .06, .9), lit([1, .3, .05], .13)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    const off = j % 2 ? .5 : 0, a = (i + off) / sides * TAU, b = (i + 1 + off) / sides * TAU, m = (a + b) / 2, f = RIB / 2 - j * h + .02, z = f - h * .62, q = paint(m, (i + j) % 2);
    s.quad(at(a, z, 1.05), at(b, z, 1.05), at(b, f, .96), at(a, f, .96), q); s.quad(at(m, z - h * .62, 1.1), at(b, z, 1.05), at(m, z, 1.052), at(a, z, 1.05), q);
  }
  s.sweep(Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * TAU) * .02, Math.sin(i / 6 * TAU) * .02] as const), Array.from({ length: 14 }, (_, i) => at(i / 14 * TAU, RIB / 2, 1.08)), GOLD, { soft: true, loop: true, carry: true });
  flame(s, [0, R * 1.04, .14], [0, .34 * (1 - v * .4), -.2], [0, 0, .42], [0, .05, -.2], FLAMES[n % 3]!);
  for (const side of [-1, 1]) flame(s, [side * R, -R * .3, 0], [side * .12, -.26, -.1], [0, 0, .3], [side * .06, 0, -.12], FLAMES[(n + 1) % 3]!);
  return s;
}
function head(): Shape {
  const s = new Shape(), SKIN = lit([.8, .06, .03], .06), FACE = lit([.95, .24, .05], .07);
  soft(s, [0, -.3, .16], [.86, .74, .84], SKIN, 1, 16, 2.4); soft(s, [0, -.12, .74], [.62, .36, .82], FACE, 2, 14, 2.8);
  // the nose, the lip all round it, and the teeth
  for (const x of [-1, 1]) { ball(s, [x * .15, .2, 1.08], .11, GOLD, 10); ball(s, [x * .15, .19, 1.17], .04, INK, 7); }
  s.tube([[-.33, -.06, .4], [-.32, -.08, .8], [-.24, -.05, 1.08], [0, -.02, 1.18], [.24, -.05, 1.08], [.32, -.08, .8], [.33, -.06, .4]], .045, GOLD, 7);
  for (const x of [-1, 1]) { for (const z of [.55, .68, .81, .93]) turned(s, [x * .29, -.2, z], [[0, 0], [.035, .13]], IVORY, 6); turned(s, [x * .19, -.32, 1.06], [[0, 0], [.05, .27]], IVORY, 7); }
  // eyes as big as fists under brows of gold; ears, horns that fork, and a jewel on its forehead
  for (const x of [-1, 1]) {
    ball(s, [x * .28, .32, .62], .17, lit([1, .92, .74], .22), 12); ball(s, [x * .31, .335, .74], .085, INK, 9);
    s.tube([[x * .08, .43, .74], [x * .22, .56, .72], [x * .4, .53, .58], [x * .5, .42, .42]], .05, GOLD, 7, true);
    flame(s, [x * .4, .16, .3], [x * .4, .16, -.2], [0, .3, 0], [0, .1, -.12], FLAMES[2]!);
    taper(s, [[x * .2, .38, .3], [x * .3, .66, .16], [x * .36, .86, -.1], [x * .34, 1.02, -.4], [x * .28, 1.2, -.62]], .065, .02, GOLD); taper(s, [[x * .35, .84, -.06], [x * .5, .98, -.12], [x * .56, 1.14, -.08]], .04, .018, GOLD);
    // (two whiskers that reach far out)
    s.tube([[x * .28, .06, 1.06], [x * .55, .16, 1.24], [x * .82, .1, 1.18], [x * 1, -.08, .98], [x * 1.12, -.12, .72]], .016, GOLD, 5, true);
  }
  ball(s, [0, .5, .56], .1, lit([.2, 1, .75], .5), 10);
  // the mane, a collar of flames that lies back over the neck
  for (const [ring, z, long] of [[0, -.06, .5], [1, .1, .38]] as const) for (let i = 0; i < 15; i++) { const a = (i + ring * .5) / 15 * TAU, c = Math.cos(a), t = Math.sin(a); flame(s, [c * .4, .06 + t * .37, z], [c * long * .8, t * long * .8, -long * .7], [-t * .19, c * .19, 0], [0, .05, -.16], FLAMES[(i + ring) % 3]!); }
  return s;
}
function jaw(): Shape {
  const s = new Shape(); soft(s, [0, -.17, .36], [.5, .15, .78], lit([.95, .24, .05], .07), 3, 12, 2.8); s.tube([[-.26, -.04, .1], [-.24, -.04, .5], [0, -.03, .74], [.24, -.04, .5], [.26, -.04, .1]], .035, GOLD, 6);
  for (const x of [-1, 1]) for (const z of [.26, .4, .54]) turned(s, [x * .2, -.04, z], [[.034, 0], [0, .12]], IVORY, 6);
  cloth(s, (u, v) => [(u - .5) * .22 * (1 - v * .5), .02 + Math.sin(v * 2.6) * .07, .12 + v * .7], 3, 6, lit([1, .06, .08], .1));
  for (let i = 0; i < 7; i++) { const x = (i - 3) * .075; flame(s, [x, -.15, .5 - Math.abs(x) * .5], [x * .3, -.42 + Math.abs(x) * .7, -.05], [.1, 0, 0], [0, 0, .12], FLAMES[i % 2]!); }
  return s;
}
function tail(): Shape {
  const s = new Shape(); taper(s, [[0, 0, .3], [0, 0, 0], [0, .03, -.3], [0, .08, -.6]], .17, .06, lit([1, .5, .1], .08));
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.3; flame(s, [0, .04, -.35], [Math.sin(a) * .34, Math.sin(a * 1.3) * .5 + .1, -.75 - Math.cos(a) * .3], [0, .2, .06], [Math.sin(i * 2.4) * .2, .12, 0], FLAMES[i % 3]!); }
  return s;
}
/** a pole: its top at 0, 1.9 m down */
function pole(): Shape { const s = new Shape(); s.tube([[0, 0, 0], [0, -1.9, 0]], .021, CANE, 7, true); s.tube([[-.02, -.1, 0], [-.02, -.24, 0]], .03, RED, 7, true); return s; }
/** the pearl it is after, in a wreath of flames (its pole is one like the others: longer where they lift it higher) */
function pearl(): Shape { const s = new Shape(); ball(s, [0, 0, 0], .19, lit([1, .86, .55], .55), 14); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; flame(s, [Math.cos(a) * .19, Math.sin(a) * .19, 0], [Math.cos(a) * .2, Math.sin(a) * .2, 0], [-Math.sin(a) * .16, Math.cos(a) * .16, 0], [-Math.sin(a) * .12, Math.cos(a) * .12, 0], FLAMES[i % 2]!); } return s; }
function drum(): Shape { const s = new Shape(); turned(s, [0, -.17, 0], [[.2, 0], [.25, .1], [.25, .24], [.2, .34]], RED, 18); for (const y of [-.17, .17]) turned(s, [0, y - .01, 0], [[0, 0], [.2, 0], [.2, .02], [0, .02]], IVORY, 18); for (const y of [-.13, .1]) turned(s, [0, y, 0], [[.235, 0], [.255, .015], [.235, .03]], GOLD, 18); return s; }
function brass(): Shape { const s = new Shape(); s.tube([[0, 0, -.006], [0, 0, .006]], .15, BRASS, 16, true); ball(s, [0, 0, 0], .05, BRASS, 8); return s; }

/** every piece in the order of `PIECE` */
export const PIECE = { head: 0, jaw: 1, tail: 2, pearl: 3, drum: 4, left: 5, right: 6, ribs: 7 } as const;
/** one after the other: all of them take 28 ms (core/breath.ts) */
export function* drawing(poles: number): Generator<undefined, Shape[]> {
  const all: Shape[] = []; for (const make of [head, jaw, tail, pearl, drum, brass, brass, ...Array.from({ length: RIBS }, (_, n) => () => rib(n)), ...Array.from({ length: poles }, () => () => pole())]) { all.push(make()); yield; } return all;
}
export const noted = (n: number): THREE.Matrix4[] => Array.from({ length: n }, () => new THREE.Matrix4());
