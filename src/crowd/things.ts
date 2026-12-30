// What people hold: umbrellas, bowls, pans, bags. One draw for each kind that is in sight, all in one material, so that nobody
// pays for the points of what he doesn't hold.
import * as THREE from 'three/webgpu';
import { attribute, frontFacing, mix, normalize, select, transformNormalToView, uniform, vec3 } from 'three/tsl';
import type { RGB } from '../town/clothes';
import { givesWay } from '../town/clearing';
import { fruit, greens, mandarin, packing } from './produce';
import { bow, yoke } from './yoke';
import { compress, PAD } from './compress';
import { inPalm } from './offer';
import { rind } from './rind';
import { basket, stave } from './bamboo';
import type { Baskets } from './loads';
import type { Doll } from '../town/jobs';
import { steady } from '../look/before';

export const THINGS = ['umbrella', 'bowl', 'sticks', 'pan', 'ladle', 'bag', 'phone', 'sword', 'pack', 'crate', 'tub', 'cage', 'stand', 'pole', 'fan', 'cut hat', 'helmet', 'sack', 'rod', 'broom', 'smoke', 'furled', 'ice', 'block', 'half', 'chips', 'lion', 'cart', 'mandarin', 'compress'] as const;
export type Thing = (typeof THINGS)[number];
/** it hangs from the left hand */ export const hung = (t: Thing): boolean => t === 'bag' || t === 'furled';
export const onHead = (t: Thing): boolean => t === 'cut hat' || t === 'helmet';

const hex = (h: number): RGB => new THREE.Color(h).toArray() as RGB;
const ICE = hex(0xb4d4de), CANE = hex(0xc4ab78), BAR = hex(0x55341f);
interface Bit { g: THREE.BufferGeometry; c: RGB; /** 1: it takes the colour of its owner's own thing */ own?: number; /** it shines so much */ glow?: number; rough?: number; peel?: boolean }
const rod = (r: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n = 5): THREE.BufferGeometry => {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), l = d.length();
  return new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
/** eight ribs, the cloth hanging a little between them. The hand is at 0 */
/** every other one of its eight panels, each stretched between two ribs and slack in the middle, so that each takes the light its own way. `rows`: from where to where, 0 the tip, 1 the hem */
function canopy(odd: 0 | 1, rows: readonly number[]): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], R = 0.54, top = 0.88, n = 4;
  for (let k = odd; k < 8; k += 2) {
    const base = pos.length / 3;
    for (const t of rows) for (let i = 0; i <= n; i++) {
      const u = i / n, a = ((k + u) / 8) * Math.PI * 2, slack = Math.sin(u * Math.PI), r = R * t * (1 - 0.085 * slack * t);
      pos.push(Math.sin(a) * r, top - 0.19 * t ** 1.8 - 0.012 * slack * t + 0.02 * slack * t ** 6, Math.cos(a) * r);
    }
    for (let y = 0; y < rows.length - 1; y++) for (let i = 0; i < n; i++) { const a = base + y * (n + 1) + i, b = a + n + 1; if (rows[y]) idx.push(a, b, a + 1); idx.push(a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** The dancing lion, over two people: its head before the first, its cloth back to behind the second, who goes 1.35 m after him. From the ground between the first one's feet; all that is cloth in the colour of who wears it */
function lion(): Bit[] {
  const GILT = hex(0xe0a030), FUR = hex(0xe8dcc4), INK = hex(0x120c0a), out: Bit[] = [], ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): THREE.BufferGeometry => new THREE.SphereGeometry(r, 14, 9).scale(sx, sy, sz).translate(x, y, z);
  // a tuft: a cone from there, leaning to (dx, dy, dz)
  const tuft = (x: number, y: number, z: number, dx: number, dy: number, dz: number, long: number, wide: number): THREE.BufferGeometry => new THREE.ConeGeometry(wide, long, 5).translate(0, long / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize())).translate(x, y, z);
  out.push({ g: ball(0.36, 0, 1.56, 0.5, 1.05, 0.86, 1), c: [1, 1, 1], own: 1, rough: 0.6 }, { g: ball(0.25, 0, 1.27, 0.62, 1.15, 0.36, 1.05), c: [0.9, 0.9, 0.9], own: 1, rough: 0.6 }, { g: ball(0.27, 0, 1.38, 0.62, 1.1, 0.3, 1), c: INK }, { g: ball(0.09, 0, 1.52, 0.88, 1.5, 0.8, 0.9), c: GILT, rough: 0.35 });
  for (const e of [-1, 1]) out.push({ g: ball(0.1, e * 0.18, 1.69, 0.77), c: hex(0xf4efe2), rough: 0.25, glow: 0.12 }, { g: ball(0.05, e * 0.19, 1.69, 0.85), c: INK, rough: 0.2 }, { g: new THREE.TorusGeometry(0.115, 0.028, 5, 14).translate(e * 0.18, 1.7, 0.77), c: GILT, rough: 0.35 }, { g: tuft(e * 0.32, 1.72, 0.38, e, 0.9, -0.2, 0.26, 0.09), c: [1, 1, 1], own: 1 }, { g: ball(0.07, e * 0.2, 1.42, 0.84), c: GILT, rough: 0.35 });
  out.push({ g: tuft(0, 1.82, 0.52, 0, 1, 0.25, 0.3, 0.075), c: GILT, rough: 0.35 }, { g: new THREE.CylinderGeometry(0.075, 0.075, 0.02, 14).rotateX(1.25).translate(0, 1.79, 0.72), c: hex(0xfff0c8), rough: 0.1, glow: 0.3 });
  // its mane, its brows and its beard, white
  for (let i = 0; i < 18; i++) { const a = -2.2 + i * 4.4 / 17; out.push({ g: tuft(Math.sin(a) * 0.32, 1.54 + Math.cos(a) * 0.28, 0.27, Math.sin(a), Math.cos(a), -0.35, 0.24, 0.07), c: FUR, rough: 0.95 }); }
  for (let i = 0; i < 9; i++) out.push({ g: tuft((i - 4) * 0.055, 1.23, 0.8 - Math.abs(i - 4) * 0.03, (i - 4) * 0.1, -1, 0.25, 0.22, 0.04), c: FUR, rough: 0.95 });
  // the back: seven bands of cloth from the mane to the tail, each a bent sheet, a white fringe under it
  const top = (z: number): number => 1.72 - 0.34 * Math.min(1, Math.max(0, (0.3 - z) / 1.6)), N = 8, at = (z: number, k: number): number[] => { const a = (k / N * 2 - 1) * 1.72; return [Math.sin(a) * 0.37, top(z) - 0.42 + Math.cos(a) * 0.42 - (Math.abs(a) > 1.4 ? 0.12 : 0), z]; };
  for (let j = 0; j < 7; j++) { const z0 = 0.3 - j * 0.3, z1 = z0 - 0.3, pos: number[] = []; for (let k = 0; k < N; k++) pos.push(...at(z0, k), ...at(z0, k + 1), ...at(z1, k), ...at(z0, k + 1), ...at(z1, k + 1), ...at(z1, k)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); out.push(j % 2 ? { g, c: GILT, rough: 0.5 } : { g, c: [1, 1, 1], own: 1, rough: 0.7 }); for (const k of [0, N]) for (const z of [z0 - 0.08, z0 - 0.22]) { const [x, y] = at(z, k); out.push({ g: tuft(x!, y! + 0.02, z, Math.sign(x!) * 0.2, -1, 0, 0.2, 0.06), c: FUR, rough: 0.95 }); } }
  out.push({ g: tuft(0, 1.34, -1.78, 0, 1, -0.9, 0.46, 0.1), c: FUR, rough: 0.95 }); return out;
}
/** m, half of how thick a rope is by which something hangs: real ones are thinner, but at 10 m a dot of the picture is 1 cm wide, and baskets on ropes of 8 mm floated */
const ROPE = 0.012;
/** A porter's cart, loaded for the market: its bar before whoever pushes it (pose `push`), its front 2.7 m ahead of the ground between his feet, a paper lantern on a cane over it */
function cart(): Bit[] {
  const PLANK = [hex(0x8a6238), hex(0x6f4c2b), hex(0x94703f)], out: Bit[] = [], box = (x: number, y: number, z: number, at: readonly [number, number, number]): THREE.BufferGeometry => new THREE.BoxGeometry(x, y, z).translate(...at);
  for (let i = 0; i < 6; i++) out.push({ g: box(0.155, 0.045, 1.72, [-0.42 + i * 0.168, 0.66, 1.8]), c: PLANK[i % 3]! });
  for (const e of [-1, 1]) {
    out.push({ g: rod(0.026, e * 0.4, 0.62, 2.6, e * 0.38, 0.95, 0.62, 6), c: BAR }, { g: new THREE.TorusGeometry(0.4, 0.034, 6, 22).rotateY(Math.PI / 2).translate(e * 0.57, 0.434, 1.75), c: BAR }, { g: new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10).rotateZ(Math.PI / 2).translate(e * 0.57, 0.434, 1.75), c: IRON });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, c = Math.cos(a) * 0.38, d = Math.sin(a) * 0.38; out.push({ g: rod(0.015, e * 0.57, 0.434 - c, 1.75 - d, e * 0.57, 0.434 + c, 1.75 + d, 4), c: PLANK[1]! }); }
    out.push({ g: box(0.03, 0.16, 1.72, [e * 0.51, 0.76, 1.8]), c: PLANK[2]! });
  }
  out.push({ g: rod(0.024, -0.42, 0.95, 0.62, 0.42, 0.95, 0.62, 6), c: BAR }, { g: rod(0.02, -0.57, 0.434, 1.75, 0.57, 0.434, 1.75, 6), c: IRON });
  // sacks behind, baskets of greens and oranges before them
  out.push({ g: sack(0.23, 0.17, 0.3).translate(-0.24, 0.86, 1.3), c: hex(0xb8a27a), rough: 0.95 }, { g: sack(0.23, 0.17, 0.3).translate(0.25, 0.86, 1.32), c: hex(0xa48c62), rough: 0.95 }, { g: sack(0.24, 0.16, 0.29).translate(0.02, 1.15, 1.31), c: hex(0xc4b088), rough: 0.95 });
  for (const [x, z, what] of [[-0.25, 1.88, 0], [0.25, 1.9, 1], [-0.24, 2.38, 1], [0.25, 2.38, 0]] as const) out.push({ g: new THREE.CylinderGeometry(0.225, 0.17, 0.26, 14, 1).translate(x, 0.815, z), c: hex(0xa07a44) }, ...(what ? laid(fruit('orange', 7, 0.21, 0.045, 2), x, 0.97, z) : [[0, 0], [0.12, 0.03], [-0.05, 0.12], [-0.12, -0.04], [0.04, -0.12]].flatMap(([a, b], i) => laid(greens(i + 21, 0.13), x + a!, i ? 0.95 : 0.99, z + b!, 0.8))));
  out.push({ g: rod(0.014, 0.5, 0.7, 2.6, 0.5, 1.95, 2.72, 5), c: POLE }, { g: rod(ROPE, 0.5, 1.95, 2.72, 0.5, 1.84, 2.78, 4), c: IRON }, { g: new THREE.SphereGeometry(0.15, 14, 9).scale(1, 0.95, 1).translate(0.5, 1.7, 2.78), c: hex(0xff7a30), glow: 0.9 });
  return out;
}
/** a full soft bag: a ball pressed towards a box */
function sack(x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position, f = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * x, f(p.getY(i)) * y, f(p.getZ(i)) * z);
  // (it sags, and creases run across it from its corners)
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) / x, b = p.getY(i) / y, c = p.getZ(i) / z, fold = 0.045 * Math.sin(b * 9 + a * 4 + Math.sin(a * 5)) + 0.03 * Math.sin(a * 11 - b * 6), low = 1 + 0.1 * Math.max(0, -b); p.setXYZ(i, p.getX(i) * (low + fold), p.getY(i) * (1 + 0.04 * Math.sin(a * 4)), p.getZ(i) * (low + 0.06 * c + fold * 1.6)); }
  g.computeVertexNormals(); return g;
}
/** His straw hat, with a wedge slashed out of the brim over the left eye: whoever has taken his side wears one (src/news, hats). Its point is at 0 */
function cutHat(): Bit[] {
  const N = 44, R = 0.294, H = 0.15, AT = 0.62, WIDE = 0.24, rows = [0.02, 0.3, 0.62, 1], straw = hex(0x937e54), out: Bit[] = [];
  // (the cut's two sides run to a point a third of the way out, a little torn)
  const reach = (a: number): number => { const d = Math.abs(a - AT) / WIDE; return d >= 1 ? R : R * (0.36 + 0.64 * d + 0.02 * Math.sin(a * 90)); };
  const angles = [...Array.from({ length: N }, (_, i) => (i / N) * Math.PI * 2), ...[-1.001, -0.999, -0.66, -0.33, 0, 0.33, 0.66, 0.999, 1.001].map((k) => AT + k * WIDE)].sort((a, b) => a - b);
  const at = (a: number, t: number, drop: number): number[] => { const r = reach(a) * t; return [Math.sin(a) * r, -H * (r / R) ** 0.92 - drop, Math.cos(a) * r]; };
  const sheet = (rings: readonly (readonly [number, number])[], over: boolean): THREE.BufferGeometry => {
    const pos = angles.flatMap((a) => rings.flatMap(([t, drop]) => at(a, t, drop))), idx: number[] = [], k = rings.length;
    angles.forEach((_, i) => { const n = (i + 1) % angles.length; for (let j = 0; j < k - 1; j++) { const [p, q, r, s] = [i * k + j, i * k + j + 1, n * k + j, n * k + j + 1]; idx.push(...(over ? [p, q, r, r, q, s] : [p, r, q, r, s, q])); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  out.push({ g: sheet(rows.map((t) => [t, 0] as const), true), c: straw, rough: 0.9 }, { g: sheet(rows.map((t) => [t, 0.008] as const), false), c: straw.map((c) => c * 0.35) as unknown as RGB, rough: 0.95 });
  out.push({ g: sheet([[0.955, -0.003], [1.012, -0.002], [1.012, 0.011]], true), c: straw.map((c) => c * 0.55) as unknown as RGB, rough: 0.9 });
  return out;
}
/** a block of ice, its edges melted uneven, white in the middle and clear at the rim: x wide, y high, z deep, standing at `y0`, so far ahead */
function jagged(x: number, y: number, z: number, y0: number, ahead = 0): Bit[] {
  const g = new THREE.BoxGeometry(x, y, z, 4, 3, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), melt = 1 - 0.09 * (Math.abs(a / x) + Math.abs(b / y) + Math.abs(c / z)) + 0.035 * Math.sin(a * 31 + b * 23 + c * 37); p.setXYZ(i, a * melt, b * melt, c * melt); } g.computeVertexNormals();
  return [{ g: g.translate(0, y0 + y / 2, ahead), c: ICE, rough: 0.12, glow: 0.05 }, { g: new THREE.BoxGeometry(x * 0.5, y * 0.03, z * 0.5).translate(0.01, y0 + y * 0.962, ahead), c: hex(0xe8f4f8), rough: 0.35, glow: 0.06 }];
}
/** loose pieces of it: so many, in a ring so wide, heaped to `high` */
const bits = (n: number, ahead: number, wide: number, high = 0): Bit[] => Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = wide * Math.sqrt((i + 0.5) / n), s = 0.022 + 0.02 * ((i * 7) % 5) / 4; return { g: new THREE.OctahedronGeometry(s).rotateX(i).rotateY(a).translate(Math.sin(a) * r, s * 0.6 + high * (1 - 0.45 * (r / wide) ** 2), ahead + Math.cos(a) * r), c: ICE, rough: 0.15, glow: 0.05 }; });
const slats = (): Bit[] => { const out: Bit[] = [], c = [hex(0x8a6238), hex(0x76522e), hex(0x94703f)]; for (let i = 0; i < 3; i++) { const y = 0.03 + i * 0.085; for (const z of [-0.15, 0.15]) out.push({ g: new THREE.BoxGeometry(0.5, 0.068, 0.014).translate(0, y, z), c: c[i] }); for (const x of [-0.245, 0.245]) out.push({ g: new THREE.BoxGeometry(0.014, 0.068, 0.3).translate(x, y, 0), c: c[(i + 1) % 3] }); } out.push({ g: new THREE.BoxGeometry(0.48, 0.012, 0.29), c: c[1] }); return out; };
/** what has its own colours: at `x`, `y`, `z` */
const laid = (all: THREE.BufferGeometry[], x: number, y: number, z: number, rough = 0.6): Bit[] => all.map((g) => ({ g: g.translate(x, y, z), c: [1, 1, 1], rough }));
const load = (): Bit[] => [...[[-0.18, -0.07], [-0.17, 0.08], [-0.04, 0.01], [0.02, 0.09]].flatMap(([x, z], i) => laid(greens(i + 3, 0.1), x, 0.215, z, 0.8)), ...laid(fruit('orange', 5, 0.115, 0.036, 2), 0.13, 0.235, 0)];
const CHINA: RGB = hex(0xb9b4a6), WOOD: RGB = hex(0x6b4526), POLE: RGB = hex(0xa88a5c), IRON: RGB = hex(0x26262a), STEEL: RGB = hex(0x8d9094), HIDE: RGB = hex(0x3a2a1f);
const BITS: Readonly<Record<Thing, () => Bit[]>> = {
  umbrella: () => [...([[0, 1], [1, 0.74]] as const).flatMap(([odd, k]): Bit[] => [{ g: canopy(odd, [0, 0.3, 0.62, 0.9]), c: [k, k, k], own: 1, glow: -1, rough: 0.8 }, { g: canopy(odd, [0.9, 1]), c: [k * 0.5, k * 0.47, k * 0.52], own: 1, glow: -1, rough: 0.8 }]), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 4) * Math.PI; return { g: rod(0.006, Math.sin(a) * 0.04, 0.885, Math.cos(a) * 0.04, Math.sin(a) * 0.32, 0.812, Math.cos(a) * 0.32, 3), c: IRON }; }), { g: rod(0.012, 0, 0.87, 0, 0, 0.93, 0, 5), c: IRON }, { g: rod(0.014, 0, -0.1, 0, 0, 0.93, 0), c: POLE, rough: 0.5 }, { g: rod(0.015, 0, -0.13, 0, 0, -0.02, 0, 6), c: WOOD }],
  compress: () => compress().map((g, i) => ({ g, c: [1, 1, 1], rough: i ? .27 : .78 })),
  mandarin: () => {
    const [peel, ...rest] = mandarin();
    return [{ g: peel, c: [1, 1, 1], peel: true }, ...laid(rest, 0, 0, 0, .47)];
  },
  bowl: () => [{ g: new THREE.SphereGeometry(0.075, 14, 5, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.36).scale(1, 0.95, 1).translate(0, 0.035, 0), c: CHINA, rough: 0.3 }, { g: new THREE.CircleGeometry(0.068, 14).rotateX(-Math.PI / 2).translate(0, 0.022, 0), c: hex(0xc49a5c), rough: 0.35 }],
  sticks: () => [-0.006, 0.006].map((x) => ({ g: rod(0.0032, x, 0, -0.06, x * 0.4, -0.03, 0.17, 4), c: WOOD })),
  pan: () => [{ g: new THREE.SphereGeometry(0.2, 14, 4, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38).scale(1, 0.75, 1).translate(0, 0.07, 0.3), c: IRON, rough: 0.45 }, { g: new THREE.CircleGeometry(0.165, 12).rotateX(-Math.PI / 2).translate(0, -0.025, 0.3), c: hex(0xb0702a) }, { g: rod(0.012, 0, 0.0, -0.04, 0, 0, 0.13), c: WOOD }],
  ladle: () => [{ g: rod(0.008, 0, 0, -0.04, 0, 0, 0.28, 4), c: WOOD }, { g: new THREE.CylinderGeometry(0.05, 0.035, 0.03, 8).translate(0, 0, 0.3), c: STEEL, rough: 0.35 }],
  // a cloth bag with two handles, hanging from the hand
  bag: () => [{ g: new THREE.BoxGeometry(0.1, 0.27, 0.32, 1, 2, 1).translate(0, -0.27, 0), c: [1, 1, 1], own: 1 }, { g: rod(0.011, 0.02, -0.15, 0.09, 0.0, 0, 0.01, 4), c: [0.7, 0.7, 0.7], own: 1 }, { g: rod(0.011, 0.02, -0.15, -0.09, 0.0, 0, -0.01, 4), c: [0.7, 0.7, 0.7], own: 1 }],
  // a round fan of palm leaf, its handle in the hand
  fan: () => [{ g: new THREE.CylinderGeometry(0.125, 0.125, 0.006, 16).rotateX(Math.PI / 2).scale(1, 1.08, 1).translate(0, 0.2, 0), c: hex(0xc2a468), glow: -0.5 }, { g: rod(0.008, 0, -0.05, 0, 0, 0.32, 0.004, 5), c: WOOD }, { g: new THREE.TorusGeometry(0.125, 0.005, 4, 20).scale(1, 1.08, 1).translate(0, 0.2, 0), c: hex(0x7a4a34) }],
  phone: () => [{ g: new THREE.BoxGeometry(0.066, 0.13, 0.009), c: IRON, rough: 0.3 }, { g: new THREE.PlaneGeometry(0.058, 0.118).rotateY(Math.PI).translate(0, 0, -0.0055), c: hex(0x9fc4e8), glow: 1.6 }],
  // in its sheath at the left hip, the hilt forward
  sword: () => [{ g: new THREE.BoxGeometry(0.03, 0.045, 0.78).translate(0, 0, -0.32), c: hex(0x17130f), rough: 0.4 }, { g: new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10).rotateX(Math.PI / 2).translate(0, 0, 0.076), c: hex(0x6a5330), rough: 0.35 }, { g: rod(0.014, 0, 0, 0.08, 0, 0, 0.31, 7), c: hex(0x4a1d16) }],
  // a trestle with baskets of fruit and greens, in front of whoever bends over it: from the ground between their feet
  stand: () => [{ g: new THREE.BoxGeometry(1.05, 0.04, 0.5).translate(0, 0.82, 0.6), c: hex(0x7a5836) }, ...[[-0.46, 0.4], [0.46, 0.4], [-0.46, 0.8], [0.46, 0.8]].map(([x, z]) => ({ g: new THREE.BoxGeometry(0.05, 0.8, 0.05).translate(x, 0.4, z), c: WOOD })), { g: new THREE.BoxGeometry(0.95, 0.1, 0.03).translate(0, 0.74, 0.38), c: WOOD },
    ...[-0.32, 0.02, 0.35].flatMap((x, k): Bit[] => [{ g: new THREE.CylinderGeometry(0.16, 0.12, 0.11, 12, 1, true).translate(x, 0.895, 0.62), c: hex(0xa07a44) }, ...laid(fruit((['orange', 'lime', 'apple'] as const)[k]!, 11 + k, 0.15, k === 1 ? 0.034 : 0.04, 2), x, 0.945, 0.62)])],
  // a carrying pole over one shoulder, a little bent by what hangs from its two ends: greens in front, oranges behind
  pole: () => [
    { g: stave(), c: POLE, rough: .48 },
    ...[-0.74, 0.74].flatMap((z): Bit[] => [
      { g: new THREE.CircleGeometry(.021, 10).scale(1, .63, 1).translate(0, -bow(.78), Math.sign(z) * .78), c: hex(0x754425) },
      ...[-.013, 0, .013].map((off): Bit => ({
        g: new THREE.TorusGeometry(.0195, .0074, 4, 10).scale(1.15, .87, 1).translate(0, -bow(z + off), z + off),
        c: hex(off ? 0x432c1c : 0x92542d), rough: .89,
      })),
      ...[0, 1, 2].map((i): Bit => { const a = (i / 3) * Math.PI * 2 + 0.4; return { g: rod(ROPE, 0, -0.03, z, Math.sin(a) * 0.2, -0.72, z + Math.cos(a) * 0.2, 4), c: hex(0x33281a) }; }),
      { g: basket(z > 0 ? 11 : 47).translate(0, 0, z), c: CANE, rough: .84 },
      { g: new THREE.CylinderGeometry(.16, .15, .018, 20).translate(0, -.893, z), c: hex(0x56371b) },
      { g: new THREE.TorusGeometry(.213, .014, 5, 24).rotateX(Math.PI / 2).translate(0, -.7, z), c: hex(0x815126) },
      { g: new THREE.CircleGeometry(.205, 20).rotateX(-Math.PI / 2).translate(0, -.737, z), c: hex(z > 0 ? 0x15250c : 0x291502) },
      ...(z > 0 ? [
        ...laid(packing(17, .206), 0, -.731, z, .69),
        ...[[0, 0], [.12, .03], [-.05, .12], [-.12, -.03], [.04, -.12]].flatMap(([x, d], i) =>
          laid(greens(i + 1, i ? .135 : .164), x!, -.723, z + d!, .57))]
        : laid(fruit('orange', 2, .205, .042, 7), 0, -.695, z, .43)),
    ]),
  ],
  // a bamboo cage with a dome and a hook, and a yellow bird on its perch. (Its bars are thicker than real ones, dark, and few: at 8 m two thin pale ones side by side are a haze)
  cage: () => [
    ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return { g: rod(0.0072, Math.sin(a) * 0.17, -0.5, Math.cos(a) * 0.17, Math.sin(a) * 0.17, -0.22, Math.cos(a) * 0.17, 3), c: BAR }; }),
    ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return { g: rod(0.0072, Math.sin(a) * 0.17, -0.22, Math.cos(a) * 0.17, Math.sin(a) * 0.035, -0.1, Math.cos(a) * 0.035, 3), c: BAR }; }),
    ...[-0.5, -0.36, -0.22].map((y) => ({ g: new THREE.TorusGeometry(0.172, 0.008, 4, 20).rotateX(Math.PI / 2).translate(0, y, 0), c: BAR })),
    { g: new THREE.CylinderGeometry(0.174, 0.174, 0.034, 20).translate(0, -0.512, 0), c: BAR }, { g: rod(0.01, 0, -0.11, 0, 0, 0, 0, 4), c: IRON }, { g: rod(0.005, -0.16, -0.39, 0, 0.16, -0.39, 0, 4), c: BAR },
    { g: new THREE.SphereGeometry(0.036, 8, 6).scale(0.8, 1.3, 0.9).translate(0, -0.345, 0), c: hex(0xd9c61c) }, { g: new THREE.SphereGeometry(0.022, 7, 5).translate(0, -0.297, 0.01), c: hex(0xb8cc3a) },
  ],
  crate: () => [...slats(), ...load()],
  // a wooden tub with suds, and the low stool of whoever washes in it: from the ground between their feet
  tub: () => [{ g: new THREE.CylinderGeometry(0.27, 0.22, 0.24, 18, 1, true).translate(0, 0.12, 0.62), c: hex(0x7c5836) }, { g: new THREE.TorusGeometry(0.262, 0.01, 5, 20).rotateX(Math.PI / 2).translate(0, 0.17, 0.62), c: IRON, rough: 0.5 }, { g: new THREE.CircleGeometry(0.25, 18).rotateX(-Math.PI / 2).translate(0, 0.19, 0.62), c: hex(0xa9b4b8), rough: 0.25 }, { g: sack(0.13, 0.05, 0.1).translate(0.03, 0.21, 0.66), c: hex(0xb8ad98) }, { g: new THREE.BoxGeometry(0.34, 0.03, 0.24).translate(0, 0.27, -0.02), c: WOOD }, ...[-0.13, 0.13].map((x) => ({ g: new THREE.BoxGeometry(0.03, 0.26, 0.2).translate(x, 0.13, -0.02), c: WOOD }))],
  'cut hat': cutHat,
  helmet: () => [{ g: new THREE.SphereGeometry(0.128, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.95, 1.02, 1.1).translate(0, -0.125, 0), c: hex(0x17191d), rough: 0.35 }, { g: new THREE.TorusGeometry(0.128, 0.007, 5, 18, Math.PI).rotateY(Math.PI / 2).scale(1, 1.03, 1.11).translate(0, -0.123, 0), c: hex(0x565d66), rough: 0.6 }],
  /** rice, of jute, with a printed band; its middle at 0 and its long side ahead */
  sack: () => [{ g: sack(0.145, 0.105, 0.31), c: hex(0xa08a62), rough: 0.95 }, { g: sack(0.148, 0.107, 0.055), c: hex(0x8c3b2a), rough: 0.95 }, { g: sack(0.05, 0.035, 0.05).translate(0.02, 0.01, 0.33), c: hex(0x8d7850), rough: 0.95 }],
  // a founder's iron, 2.2 m of it, held through both palms: the hind hand is at 0, a flat blade across its end
  rod: () => [{ g: rod(0.0125, 0, 0, -0.42, 0, 0, 1.76, 6), c: IRON, rough: 0.55 }, { g: new THREE.BoxGeometry(0.13, 0.05, 0.014).translate(0, -0.012, 1.765), c: IRON, rough: 0.7 }, { g: new THREE.TorusGeometry(0.03, 0.009, 4, 10).rotateY(Math.PI / 2).translate(0, 0, -0.448), c: IRON, rough: 0.55 }],
  // an umbrella that is shut: the cloth wound round its stick, a strap round that, and its tip a hand over the ground
  furled: () => [{ g: new THREE.CylinderGeometry(0.034, 0.014, 0.5, 8).translate(0, -0.33, 0), c: [0.8, 0.8, 0.8], own: 1, rough: 0.8 }, { g: new THREE.CylinderGeometry(0.036, 0.036, 0.03, 8).translate(0, -0.2, 0), c: [0.5, 0.5, 0.5], own: 1 }, { g: rod(0.007, 0, -0.66, 0, 0, -0.58, 0), c: IRON }, { g: rod(0.008, 0, -0.1, 0, 0, 0, 0), c: IRON }, { g: rod(0.015, 0, -0.03, 0, 0, 0.07, 0, 6), c: WOOD }],
  // a broom of twigs on a stick: it lies as the rod does, from the upper hand down past the lower one
  broom: () => [{ g: rod(0.013, 0, 0, -0.12, 0, 0, 0.92, 6), c: WOOD }, { g: new THREE.CylinderGeometry(0.03, 0.12, 0.4, 9).scale(1, 1, 0.55).rotateX(-Math.PI / 2).translate(0, 0, 1.1), c: hex(0x9a7c46), rough: 1 }, { g: new THREE.TorusGeometry(0.032, 0.008, 4, 10).translate(0, 0, 0.93), c: hex(0x7a2f24) }],
  smoke: () => [{ g: rod(0.0045, 0, 0, 0, 0, 0, 0.07, 5), c: [0.8, 0.78, 0.72] }, { g: rod(0.005, 0, 0, 0.07, 0, 0, 0.079, 5), c: hex(0xff6a24), glow: 1 }],
  // ice: a block on a board before the belly, wrapped in jute below; the same on the floor before whoever breaks it, whole and half; and a small tub full of pieces
  ice: () => [{ g: new THREE.BoxGeometry(0.5, 0.022, 0.3), c: hex(0x76522e) }, ...jagged(0.44, 0.22, 0.25, 0.012), { g: sack(0.235, 0.05, 0.14).translate(0, 0.045, 0), c: hex(0x8f7c58), rough: 0.95 }],
  block: () => [...jagged(0.46, 0.3, 0.3, 0, 1.35), ...bits(9, 1.35, 0.42)],
  half: () => [...jagged(0.24, 0.2, 0.26, 0, 1.35), ...bits(22, 1.35, 0.5)],
  chips: () => [{ g: new THREE.CylinderGeometry(0.2, 0.165, 0.17, 16, 1, true).translate(0, 0.085, 0), c: hex(0x7c5836) }, { g: new THREE.TorusGeometry(0.196, 0.009, 5, 18).rotateX(Math.PI / 2).translate(0, 0.13, 0), c: IRON, rough: 0.5 }, { g: new THREE.CircleGeometry(0.17, 16).rotateX(-Math.PI / 2).translate(0, 0.03, 0), c: hex(0x3a2a1a) }, ...bits(26, 0, 0.15, 0.15)],
  lion, cart,
  pack: () => [{ g: sack(0.145, 0.19, 0.085).translate(0, -0.05, -0.05), c: [1, 1, 1], own: 1 }, { g: sack(0.1, 0.075, 0.035).translate(0, -0.12, -0.13), c: HIDE }, { g: sack(0.13, 0.05, 0.07).translate(0, 0.11, -0.06), c: HIDE }],
};

/** their points, worked out once: each new crowd made all of them anew, and as he came down into the market that held one picture for 90 ms */ const POINTS = new Map<Thing, Readonly<Record<'position' | 'normal' | 'aCol' | 'aHow', Float32Array>>>();
function points(name: Thing): Readonly<Record<'position' | 'normal' | 'aCol' | 'aHow', Float32Array>> {
  const had = POINTS.get(name); if (had) return had;
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], how: number[] = [];
  for (const { g: raw, c, own = 0, glow = 0, rough = 0.75, peel } of BITS[name]()) {
    const g = raw.index ? raw.toNonIndexed() : raw, p = g.attributes.position, n = g.attributes.normal;
    const paint = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      // Each rope has vertices at its two ends only. Mark the low end with
      // its basket. The high end stays fixed to the bamboo.
      const weight = name === 'pole' && p.getY(i) < -.35 ? -1 : own;
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nrm.push(n.getX(i), n.getY(i), n.getZ(i));
      if (paint) col.push(paint.getX(i), paint.getY(i), paint.getZ(i), weight);
      else col.push(...c, weight);
      if (peel) how.push(-1 - g.attributes.uv.getX(i), g.attributes.uv.getY(i));
      else how.push(rough, glow);
    }
  }
  const is = { position: new Float32Array(pos), normal: new Float32Array(nrm), aCol: new Float32Array(col), aHow: new Float32Array(how) }; POINTS.set(name, is); return is;
}
/** (an attribute of its own for each crowd: whoever takes his crowd away takes its buffers off the graphics card) */
function geometry(name: Thing): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), p = points(name); for (const [k, n] of [['position', 3], ['normal', 3], ['aCol', 4], ['aHow', 2]] as const) g.setAttribute(k, new THREE.BufferAttribute(p[k], n)); return g;
}

const STRIDE = 20, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _a = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

export class Things {
  /** a mesh for each kind: seen while somebody has one */ readonly mesh = new THREE.Group(); readonly meshes: readonly THREE.Mesh[]; readonly material: THREE.Material;
  /** what draws nothing but where their points fall on the ground (sun-shade.ts) */ readonly flat: (press: (p: any) => any) => THREE.Material;
  private readonly kinds: { data: Float32Array; buf: THREE.InstancedInterleavedBuffer; geo: THREE.InstancedBufferGeometry; n: number }[];
  /** `most`: of one kind */
  constructor(private readonly most = 60) {
    this.kinds = THINGS.map((name) => {
      /* (not marked DynamicDrawUsage: three then sends all of it, empty seats too, again in each pass; `end` says what changed) */ const data = new Float32Array(most * STRIDE), buf = new THREE.InstancedInterleavedBuffer(data, STRIDE, 1), geo = geometry(name);
      ['iX', 'iY', 'iZ', 'iOwn', 'iAt'].forEach((at, i) => geo.setAttribute(at, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); geo.instanceCount = 0;
      return { data, buf, geo, n: 0 };
    });
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), a = (name: string, type: string): any => attribute(name, type as 'vec4');
    const x = a('iX', 'vec4'), y = a('iY', 'vec4'), z = a('iZ', 'vec4'), own = a('iOwn', 'vec4'), how = a('aHow', 'vec2'), col = a('aCol', 'vec4'), p = a('position', 'vec3'), n = a('normal', 'vec3');
    // A pole has no dye. Its four instance floats carry two local offsets.
    // Vertical lift follows the circular arc, h ~ r² / (2 * rope length).
    const swing: any = select(p.z.greaterThan(0), own.xy, own.zw);
    const point = p.add((vec3 as any)(swing.x, swing.dot(swing).mul(.69444), swing.y).mul(col.w.negate().max(0)));
    const place: any = (vec3 as any)(x.xyz.dot(point).add(x.w), y.xyz.dot(point).add(y.w), z.xyz.dot(point).add(z.w)); m.positionNode = place;
    this.flat = (press) => { const f = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false }); f.positionNode = press(place); return f; };
    const normal = transformNormalToView(normalize((vec3 as any)(x.xyz.dot(n), y.xyz.dot(n), z.xyz.dot(n)))).toVarying();
    const finish = how.toVarying(), peel = finish.x.lessThan(0), surface = rind(normal, finish);
    m.normalNode = surface.xyz; m.roughnessNode = surface.w;
    const dye = surface.w.sub(.365).mul(-.82).add(1);
    const colour = col.xyz.mul(mix(1, own.xyz, col.w.max(0))).toVarying().mul(select(peel, dye, 1));
    // (a sunshade, `glow` below nothing, lets some of the sun through: that is all the light its underside has. The normal is its top's on both sides)
    const glow: any = select(peel, 0, finish.y); m.emissiveNode = colour.mul(glow.max(0)); m.colorNode = colour.mul(mix(1, select(frontFacing, 1, this.through), glow.negate().clamp(0, 1)));
    /* eslint-enable @typescript-eslint/no-explicit-any */
    m.name = 'crowd, things'; this.material = givesWay(steady(m), 'figure'); this.mesh.name = 'things';
    this.meshes = this.kinds.map(({ geo }, i) => { const own = new THREE.Mesh(geo, this.material); own.name = THINGS[i]; own.frustumCulled = false; own.visible = false; own.receiveShadow = true; return own; });
    this.mesh.add(...this.meshes);
  }
  /** how many are held */ get n(): number { return this.kinds.reduce((s, k) => s + k.n, 0); }
  /** how much of the light comes through a sunshade */
  readonly through = uniform(0.3);
  begin(): void { for (const k of this.kinds) k.n = 0; }
  /** at that place and turn of the world */
  add(t: Thing, p: THREE.Vector3, q: THREE.Quaternion, own: RGB, size = 1, load?: Baskets, dt = 0, feet = p): void {
    const kind = this.kinds[THINGS.indexOf(t)]; if (kind.n >= this.most) return;
    const e = _m.compose(p, q, _s.setScalar(size)).elements, o = kind.n++ * STRIDE, d = kind.data;
    for (let r = 0; r < 3; r++) { d[o + r * 4] = e[r]; d[o + r * 4 + 1] = e[4 + r]; d[o + r * 4 + 2] = e[8 + r]; d[o + r * 4 + 3] = e[12 + r]; }
    // In a tight pass the carrier disappears from head to shoe. Use
    // the same point for the item even if it is held out at arm's length.
    d[o + 16] = feet.x; d[o + 17] = feet.y; d[o + 18] = feet.z;
    if (t === 'pole') {
      if (load) d.set(load.offset(p, q, dt), o + 12);
      else d.fill(0, o + 12, o + 16);
    } else { d[o + 12] = own[0]; d[o + 13] = own[1]; d[o + 14] = own[2]; }
  }
  /** in the hands of somebody whose pose is known (their feet at x, y, z), or of somebody far off, where the hands are as good as guessed */
  held(t: Thing, doll: Doll | null, x: number, y: number, z: number, facing: number, tall: number, own: RGB, /** of somebody far off: where the left hand is, or the crown of the head */ hand?: THREE.Vector3, load?: Baskets, dt = 0): void {
    place(t, doll, tall, _p, _q); if (hand && (hung(t) || onHead(t))) _p.copy(hand);
    _p.applyAxisAngle(Y, facing); _p.x += x; _p.y += y; _p.z += z;
    // (a small person's umbrella is a little smaller, and no higher over the head)
    const size = t === 'umbrella' ? Math.min(1, tall / 1.7) : (t === 'mandarin' || t === 'compress') && doll ? doll.rig.m.hand / .189 : 1;
    this.add(t, _p, _q.premultiply(_turn.setFromAxisAngle(Y, facing)), own, size, load, dt, _a.set(x, y, z));
  }
  end(): void { this.kinds.forEach(({ geo, buf, n }, i) => { geo.instanceCount = n; this.meshes[i].visible = n > 0; if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * STRIDE); buf.needsUpdate = true; } }); }
}
const UPTURN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const _turn = new THREE.Quaternion(), _far = new THREE.Vector3(), _e = new THREE.Euler();

/** where it is on them, in their own space: x is their left, y up, z ahead */
function place(t: Thing, d: Doll | null, tall: number, p: THREE.Vector3, q: THREE.Quaternion): void {
  const k = tall / 1.7, w = (bone: string, x: number, y: number, z: number): THREE.Vector3 => (d ? _a.copy(d.wp[d.rig.id[bone]]) : _a.set(x * k, y * k, z * k)), along = (side: 'L' | 'R'): THREE.Vector3 => { const id = d!.rig.id; return _a.copy(d!.wp[id['hand' + side]]).sub(d!.wp[id['fore' + side]]).normalize(); };
  q.identity();
  switch (t) {
    // (through the palm, and leaning back over the head)
    case 'umbrella': p.copy(w('handR', -0.23, 1.12, 0.2)); if (d) p.addScaledVector(along('R'), 0.085); else p.z += 0.085 * k; p.y -= 0.03; q.setFromEuler(_e.set(-0.14, 0, -0.2)); return;
    case 'compress': {
      if (!d) { p.set(-.1, 1.18, .28).multiplyScalar(k); return; }
      const hand = d.rig.id.handR;
      q.copy(d.wq[hand]);
      p.copy(PAD).multiplyScalar(d.rig.m.hand / .189).applyQuaternion(q).add(d.wp[hand]);
      return;
    }
    case 'mandarin': {
      if (!d) { p.set(-.12, 1.13, .39).multiplyScalar(k); return; }
      inPalm(d, p);
      q.copy(d.wq[d.rig.id.handR]).multiply(UPTURN);
      return;
    }
    case 'bowl': p.copy(w('handL', 0.09, 1.2, 0.3)); p.x -= 0.02; p.y += 0.03; p.z += 0.07; return;
    case 'sticks': {
      // from the fingers to the bowl, or to the mouth, whichever the hand is nearer to
      p.copy(w('handR', -0.05, 1.3, 0.3)); if (!d) return;
      const id = d.rig.id, bowl = d.wp[id.handL], head = d.wp[id.head], k = Math.min(1, Math.max(0, (p.y - bowl.y - 0.13) / Math.max(0.05, head.y - bowl.y - 0.18)));
      p.addScaledVector(along('R'), 0.075);
      _a.set(bowl.x - 0.02 + (head.x - bowl.x + 0.02) * k, bowl.y + 0.05 + (head.y + 0.02 - bowl.y - 0.05) * k, bowl.z + 0.07 + (head.z + 0.1 - bowl.z - 0.07) * k).sub(p).normalize();
      q.setFromUnitVectors(Z, _a); return;
    }
    case 'pan': case 'ladle': { const s = t === 'pan' ? 'L' : 'R'; p.copy(w('hand' + s, s === 'L' ? 0.15 : -0.12, 1.02, 0.42)); if (d) { const f = along(s); p.addScaledVector(f, 0.07); if (t === 'ladle') q.setFromUnitVectors(Z, f); } return; }
    case 'pole':
      if (d) yoke(d, p, q);
      else { p.set(-.19 * k + .025, 1.36 * k + .075, 0); q.setFromEuler(_e.set(-.026, .05, 0)); }
      return;
    case 'cage': p.copy(w('handL', 0.36, 0.8, 0.1)); p.y -= 0.07; p.x += 0.05; return;
    case 'bag': p.copy(w('handL', 0.24, 0.76, 0.03)); p.y -= 0.06; return;
    case 'furled': p.copy(w('handL', 0.24, 0.76, 0.03)); p.y -= 0.03; q.setFromEuler(_e.set(-0.2, 0, 0.05)); return;
    case 'fan': p.copy(w('handR', -0.1, 1.2, 0.27)); if (d) p.addScaledVector(along('R'), 0.07); q.setFromEuler(_e.set(-0.35, 0.3, 0.5)); return;
    case 'phone': p.copy(w('handR', -0.06, 1.16, 0.3)); p.y += 0.07; p.z += 0.03; q.setFromEuler(_e.set(0.45, 0, 0)); return;
    case 'sword': p.copy(w('hips', 0, 0.98, 0)); p.x += 0.19 * k; p.y += 0.03; p.z += 0.02; q.setFromEuler(_e.set(-0.98, 0.1, 0)); return;
    case 'crate': case 'ice': case 'chips': p.copy(w('handL', 0.2, 0.93, 0.3)); if (d) p.add(d.wp[d.rig.id.handR]).multiplyScalar(0.5); else p.x = 0; p.y += 0.01; p.z += 0.07; return;
    case 'smoke': p.copy(w('handR', -0.2, 1.02, 0.17)); if (d) p.addScaledVector(along('R'), 0.085); p.z += 0.015; q.setFromEuler(_e.set(-0.25, 0.25, 0)); return;
    case 'rod': case 'broom': { const to = _far.copy(w('handL', 0.03, 0.86, 0.52)); if (d) to.addScaledVector(along('L'), 0.07); p.copy(w('handR', -0.17, 1.05, 0.1)); if (d) p.addScaledVector(along('R'), 0.07); q.setFromUnitVectors(Z, to.sub(p).normalize()); return; }
    case 'tub': case 'stand': case 'block': case 'half': case 'lion': case 'cart': p.set(0, 0, 0); return;
    // (as high over the head's joint as the street's own hats: hero/garments.ts, hat)
    case 'cut hat': case 'helmet': {
      if (!d) { p.set(0, tall + 0.09, 0.01); return; }
      const { m, id, restPos, restQ } = d.rig, h = id.head; q.copy(d.wq[h]).multiply(_turn.copy(restQ[h]).invert());
      p.set(0, m.H + m.sole + 0.08 * m.hk - restPos[h].y, 0.004 - restPos[h].z).applyQuaternion(q).add(d.wp[h]); return;
    }
    // (over the shoulder and against the neck; what hangs over is behind)
    case 'sack': p.copy(w('armR', -0.19, 1.36, 0)); p.x -= 0.045 * k; p.y += 0.135 * k; p.z -= 0.03; q.setFromEuler(_e.set(-0.12, 0.16, 0.22)); return;
    case 'pack': p.copy(w('chest', 0, 1.25, -0.02)); p.y += 0.03; p.z -= 0.12; if (d) { const id = d.rig.id.chest; q.copy(d.wq[id]).multiply(_turn.copy(d.rig.restQ[id]).invert()); } return;
  }
}
