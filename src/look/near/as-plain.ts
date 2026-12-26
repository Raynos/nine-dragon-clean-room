// What is drawn with the districts' kit (../parts/shape.ts) as a piece of the plain city: the same corners, each paint as the nearest colour of the city's own palette. So it hangs in the very light of the
// boxes it lies on. In the districts' material a red rail on a red rail was half as bright, for that one gets its light from lamps, and the plain city's was reckoned beforehand.
import * as THREE from 'three/webgpu';
import { SCANS } from '../scans/scans';

/** the numbers of kinds (pages/city/look.ts): concrete, and heavy metal, whose near material is iron */
const STONE = 16, IRON = 38;
/** the palette as light, as the city's material reads it, by its square root: there one step looks like another */
const lights = new WeakMap<readonly number[], number[][]>(), lit = (palette: readonly number[]): number[][] => { let l = lights.get(palette); if (!l) lights.set(palette, (l = palette.map((v) => [v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.sqrt(Math.min(0.85, (x / 255) ** 2 * 1.2)))))); return l; };
/** the number of the colour in the palette that comes nearest */
export function nearest(palette: readonly number[], light: readonly number[]): number { const c = light.map((v) => Math.sqrt(Math.max(0, v))); let best = 0, least = Infinity; for (const [i, p] of lit(palette).entries()) { const d = (p[0]! - c[0]!) ** 2 + (p[1]! - c[1]!) ** 2 + (p[2]! - c[2]!) ** 2; if (d < least) { least = d; best = i; } } return best; }

/** the colour of a scan and a tint, by their bytes: the same few come again in every piece */
const known = new WeakMap<readonly number[], Map<number, number>>();
/** One colour to a triangle: the palette's numbers cannot be blended */
export function asPlain(g: THREE.BufferGeometry, palette: readonly number[]): THREE.BufferGeometry {
  const p = g.attributes.position!.array, n = g.attributes.normal!.array as Int8Array, c = g.attributes.aTint!.array as Uint8Array, s = g.attributes.aSurf!.array as Uint8Array, of = g.index!.array, most = of.length, pos = new Float32Array(most * 3), nrm = new Int8Array(most * 4), tone = new Uint8Array(most * 4), idx = new Uint32Array(most);
  // (a corner nearly always has one colour in all its triangles: that one is looked up in a list, and only a second one by its number)
  const first = new Int32Array(p.length / 3).fill(-1), more = new Map<number, number>(); let dyes = known.get(palette), many = 0; if (!dyes) known.set(palette, (dyes = new Map()));
  for (let i = 0; i < most; i += 3) {
    const a = of[i]! * 4, b = of[i + 1]! * 4, d = of[i + 2]! * 4, layer = s[a]!, r = (c[a]! + c[b]! + c[d]!) >> 3, e = (c[a + 1]! + c[b + 1]! + c[d + 1]!) >> 3, l = (c[a + 2]! + c[b + 2]! + c[d + 2]!) >> 3, key = (r << 21) | (e << 14) | (l << 7) | Math.min(127, layer), scan = SCANS[layer];
    // (a tint goes up to 2, half of it in a byte: 765 / 8 is three corners of 2)
    let dye = dyes.get(key); if (dye === undefined) dyes.set(key, (dye = nearest(palette, [r, e, l].map((v, k) => (v / 95.6) * 2 * (scan ? (scan.mean as number[])[k]! : 1))))); const kind = scan?.kind === 'concrete' ? STONE : IRON;
    for (let k = 0; k < 3; k++) {
      const q = of[i + k]!, one = first[q]!; let id = one >= 0 && tone[one * 4 + 1] === dye && tone[one * 4] === kind ? one : -1; const other = q * 512 + dye * 2 + (kind === STONE ? 0 : 1); if (id < 0 && one >= 0) id = more.get(other) ?? -1;
      if (id < 0) { id = many++; if (one < 0) first[q] = id; else more.set(other, id); for (let m = 0; m < 3; m++) { pos[id * 3 + m] = p[q * 3 + m]!; nrm[id * 4 + m] = n[q * 4 + m]!; } nrm[id * 4 + 3] = kind; tone[id * 4] = kind; tone[id * 4 + 1] = dye; tone[id * 4 + 3] = (layer * 7) % 256; } idx[i + k] = id;
    }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, many * 3), 3)); out.setAttribute('normal', new THREE.BufferAttribute(nrm.slice(0, many * 4), 4, true)); out.setAttribute('tone', new THREE.BufferAttribute(tone.slice(0, many * 4), 4, true)); out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingBox(); out.computeBoundingSphere(); return out;
}
