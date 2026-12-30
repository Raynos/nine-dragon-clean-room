// Fruit and greens in the baskets that people carry and sell from (things.ts): each with its own colour at every point, so that none looks like a ball of plastic
// where he passes close by. No picture and no material of its own: the crowd's things have one for all.
import * as THREE from 'three/webgpu';
import { hash2 } from '../core/rng';
import type { RGB } from '../town/clothes';

const hex = (h: number): RGB => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const paints = (g: THREE.BufferGeometry, of: (x: number, y: number, z: number) => RGB): THREE.BufferGeometry => { const p = g.attributes.position!, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(of(p.getX(i), p.getY(i), p.getZ(i)), i * 3); return g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
const times = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k], between = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const LEAF = hex(0x3f6a26), STEM = hex(0x4a5a24);
export const FRUIT = { orange: [hex(0xd8701c), hex(0xe89a30)], apple: [hex(0xa8241c), hex(0xd08a3a)], lime: [hex(0x5c8a2c), hex(0x9ab844)] } as const satisfies Record<string, readonly [RGB, RGB]>;

/** one leaf from 0 along +z, bent down at its tip; `pale` at its foot */
function leaf(long: number, wide: number, bend: number, dark: RGB, pale: RGB, parts = 3): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(2, 1, 2, parts).rotateX(Math.PI / 2), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { const side = p.getX(i), k = 0.5 - p.getZ(i), w = Math.sin((k * 0.9 + 0.07) * Math.PI) ** 0.6 * (0.55 + 0.6 * k) * wide; p.setXYZ(i, side * w, Math.sin(k * 2.2) * bend + Math.abs(side) * w * 0.35, k * long); }
  g.computeVertexNormals(); return paints(g, (x, _, z) => between(pale, dark, Math.min(1, (z / long) ** 2 * 0.7 + Math.abs(x) / wide * 1.1)));
}
/** A loose fruit can turn over in the light. The stem sits below the
 * shoulder of the skin. Keep a slight green patch under its leaf. */
export function mandarin(): THREE.BufferGeometry[] {
  const slices = 14, belts = 10, g = new THREE.SphereGeometry(1, slices, belts), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fold = Math.cos(8 * Math.atan2(z, x) + y * .35);
    const radius = .041 * (1 + .014 * fold + .021 * x * z);
    const dent = Math.exp(-24 * (x * x + z * z));
    p.setXYZ(i, x * radius, y * (.036 - .0041 * dent) + .0007 * x, z * radius);
  }
  g.computeVertexNormals();
  // The mould has separate points at its two edges. Share the light
  // there and at the poles, including the unused corners of the UVs.
  const n = g.attributes.normal, shared = new THREE.Vector3(), stride = slices + 1;
  for (let j = 1; j < belts; j++) {
    const a = j * stride, b = a + slices;
    shared.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, shared.x, shared.y, shared.z); n.setXYZ(b, shared.x, shared.y, shared.z);
  }
  for (let i = 0; i <= slices; i++) {
    n.setXYZ(i, 0, 1, 0); n.setXYZ(belts * stride + i, 0, -1, 0);
  }
  const amber = hex(0xef7213), gold = hex(0xffad26), patch = hex(0x829525);
  paints(g, (x, y, z) => {
    const light = .35 + .14 * Math.sin(x * 147 + z * 85) + .12 * Math.sin(y * 285 + z * 201);
    const under = Math.exp(-3100 * ((x - .007) ** 2 + (y - .034) ** 2 + z * z));
    // In the offer the fruit turns with the palm. These are the
    // bearing points on its rind in mm, measured with the bent hand.
    const close = (u: number, v: number, w: number, reach: number) =>
      Math.exp(-((x * 1000 - u) ** 2 + (y * 1000 - v) ** 2 + (z * 1000 - w) ** 2) / (reach * reach));
    const thumb = close(-39, -3, -4, 14), palm = close(5, -31, -17, 21);
    const fingers = Math.max(close(-23, -26, 19, 13), close(-2, -28, 24, 14), close(19, -26, 20, 12));
    const shade = Math.max(.52 * thumb, .48 * palm, .41 * fingers, .22 * close(36, -6, 23, 14));
    return times(between(between(amber, gold, light), patch, under), (.86 + 6 * y) * (1 - shade));
  });
  const stem = paints(new THREE.CylinderGeometry(.0018, .004, .012, 6).translate(0, .037, 0), () => STEM);
  // The five points of the calyx lie against the shoulder of the
  // fruit. Turn its remaining leaf away from the thumb.
  const crown = new THREE.RingGeometry(.002, .007, 10).rotateX(-Math.PI / 2), edge = crown.attributes.position;
  for (let i = 0; i < edge.count; i++) {
    const reach = i < 11 ? 1 : i % 2 ? 1.28 : .61;
    const height = i < 11 ? .0321 : i % 2 ? .0344 : .0331;
    edge.setXYZ(i, edge.getX(i) * reach, height, edge.getZ(i) * reach);
  }
  crown.computeVertexNormals();
  paints(crown, (_, y) => times(STEM, .56 + (y - .032) * 430));
  const tip = leaf(.043, .011, .008, LEAF, times(LEAF, 1.44), 5);
  const blade = tip.attributes.position;
  for (let i = 0; i < blade.count; i++)
    blade.setY(i, blade.getY(i) + blade.getX(i) * Math.sin(blade.getZ(i) * 106) * .32);
  tip.computeVertexNormals();
  return [g, stem, tip.rotateY(.88).translate(0, .041, 0), crown];
}

/** So many fruit of `r` m heaped in a round basket `wide` m to its rim, in layers, the lowest at y 0; and a leaf here and there */
export function fruit(of: keyof typeof FRUIT, seed: number, wide: number, r: number, leaves = 3): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [], [skin, light] = FRUIT[of]; let n = 0;
  // (in the gaps between the lowest there is shade, not the basket's bottom)
  out.push(paints(new THREE.CircleGeometry(wide, 12).rotateX(-Math.PI / 2).translate(0, -r * 0.35, 0), () => times(skin, 0.16)));
  for (let ring = wide - r * 0.9, y = 0, layer = 0; layer < 3 && ring > -r; ring -= r * 1.15, y += r * 1.05, layer++) for (let at = ring; at > -r * 0.5; at -= r * 1.95) {
    if (layer < 2 && at < ring - r * 2) break; const many = at < r ? 1 : Math.floor((Math.PI * 2 * at) / (r * 2.02)), turn = hash2(seed, layer) * 6;
    for (let i = 0; i < many; i++) {
      const k = ++n, a = turn + (i / many) * Math.PI * 2, s = r * (0.92 + hash2(seed, k) * 0.14), hue = between(skin, light, hash2(seed, k, 1) * 0.75), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(hash2(seed, k, 2) * 2 - 1, 0, hash2(seed, k, 3) * 2 - 1)), d = at < r ? 0 : at;
      const g = new THREE.IcosahedronGeometry(s, 1), top = Math.max(...Array.from({ length: g.attributes.position!.count }, (_, j) => g.attributes.position!.getY(j)));
      paints(g, (_, h) => (h > top - 1e-4 ? STEM : between(times(hue, 0.72), hue, (h / s + 1) / 2)));
      out.push(g.scale(1, of === 'apple' ? 0.92 : 0.95, 1).applyQuaternion(q).translate(Math.cos(a) * d, y + hash2(seed, k, 4) * r * 0.2, Math.sin(a) * d)); shades(out.at(-1)!, y - r, y + r * 0.6); out.push(above(out.pop()!, y - r * 0.3));
    }
  }
  for (let i = 0; i < leaves; i++) { const a = hash2(seed, i, 7) * Math.PI * 2, d = wide * (0.25 + 0.45 * hash2(seed, i, 8)); out.push(leaf(r * 1.9, r * 0.55, r * 0.35, LEAF, times(LEAF, 1.5)).rotateY(hash2(seed, i, 9) * 6).translate(Math.cos(a) * d, r * (3 - 2.2 * d / wide), Math.sin(a) * d)); }
  return out;
}
/** without the triangles that lie lower than that: nobody sees them in a heap */
function above(g: THREE.BufferGeometry, low: number): THREE.BufferGeometry {
  const p = g.attributes.position!, keep: number[] = []; for (let i = 0; i < p.count; i += 3) if (p.getY(i) + p.getY(i + 1) + p.getY(i + 2) > low * 3) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color'] as const) { const a = g.attributes[name]!; out.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i)]), 3)); } return out;
}
/** darker towards the bottom of a heap, where no light comes */
function shades(g: THREE.BufferGeometry, from: number, to: number): void { const p = g.attributes.position!, c = g.attributes.color!; for (let i = 0; i < p.count; i++) { const k = 0.35 + 0.65 * Math.min(1, Math.max(0, (p.getY(i) - from) / (to - from))); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }
/** Loose outer leaves pressed under the stalks to cushion the basket. */
export function packing(seed: number, radius: number): THREE.BufferGeometry[] {
  return Array.from({ length: 14 }, (_, i) => {
    const k = hash2(seed, i);
    return leaf(radius * (.95 + .16 * k), radius * .39, radius * (.09 + .08 * k), times(LEAF, .63), times(STEM, .42))
      .rotateY((i + k * .3) * Math.PI / 7);
  });
}

/** a head of greens of `r` m, open like a rosette, its foot at y 0 */
export function greens(seed: number, r: number): THREE.BufferGeometry[] {
  const dark = between(hex(0x3f7228), hex(0x6d9a3a), hash2(seed, 1)), pale = hex(0xbccb8a);
  // (three rings, the inner ones steeper, smaller and paler)
  return [[7, 1, -0.45, 0.3], [5, 0.86, -0.85, 0.34], [4, 0.62, -1.25, 0.3]].flatMap(([many, k, lean, bend], ring) => Array.from({ length: many! }, (_, i) => {
    const l = k! * (0.9 + hash2(seed, ring, i) * 0.2), g = leaf(r * 1.15 * l, r * 0.36 * l, r * bend!, times(dark, 0.75 + ring * 0.25), ring === 2 ? times(pale, 1.1) : pale, 4).rotateZ((hash2(seed, i, ring + 5) - 0.5) * 0.5).rotateX(lean! + (hash2(seed, i, ring) - 0.5) * 0.25).rotateY((i / many!) * Math.PI * 2 + ring * 0.6 + hash2(seed, i) * 0.4);
    shades(g, -r * 0.1, r * (0.35 + ring * 0.15)); return g;
  }));
}
