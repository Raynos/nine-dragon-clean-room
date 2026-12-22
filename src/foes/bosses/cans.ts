// Luk's two water cans: old square twenty litre tins, dented, with rust at the edges, a spout and a wire bail. Each is one mesh, and both share one
// material and one picture. Our own work: the picture (cans.webp, four sides by two cans) was painted with an image model for this game.
import * as THREE from 'three/webgpu';
import url from './cans.webp?url';

/** width, height, depth (m); the fight's reach and how he sets them down follow these */
export const CAN = [0.26, 0.36, 0.26] as const;
/** the rope is tied this high over the lid, at the origin */
const UP = 0.11;

/** a cell of the picture: its left edge and its right edge, its top and its foot (0 to 1, from the upper left) */
type Cell = readonly [number, number, number, number];
const cell = (col: number, top: number, foot: number): Cell => [(col + 0.016) / 4, (col + 0.984) / 4, top, foot];
const row = (n: 0 | 1) => { const t = n / 2; return { label: cell(0, t + 0.004, t + 0.493), side: cell(1, t + 0.004, t + 0.493), back: cell(2, t + 0.004, t + 0.493), lid: cell(3, t + 0.006, t + 0.229), base: cell(3, t + 0.238, t + 0.492) }; };

/** a blow it once took: where on the can (from the middle of its foot), which way it went in, how deep and how wide */
interface Dent { at: readonly [number, number, number]; in: readonly [number, number, number]; deep: number; wide: number }
const DENTS: readonly (readonly Dent[])[] = [
  [{ at: [0.13, 0.05, 0.13], in: [-0.7, 0.1, -0.7], deep: 0.03, wide: 0.1 }, { at: [0.13, 0.2, 0], in: [-1, 0, 0], deep: 0.016, wide: 0.13 }, { at: [-0.13, 0.25, -0.05], in: [1, 0, 0], deep: 0.014, wide: 0.08 }, { at: [-0.05, 0.36, -0.13], in: [0.1, -0.5, 0.8], deep: 0.016, wide: 0.08 }],
  [{ at: [0.13, 0.235, 0.032], in: [-1, 0, 0], deep: 0.034, wide: 0.085 }, { at: [-0.13, 0.33, 0.13], in: [0.7, -0.2, -0.7], deep: 0.028, wide: 0.09 }, { at: [0.02, 0.1, -0.13], in: [0, 0, 1], deep: 0.02, wide: 0.12 }],
];

/** half of a rounded corner, a flat side, half of the next corner: x along the side and z outwards, from left to right */
function outline(w: number, r: number): [number, number, number][] {
  const a = w / 2, arc = (from: number, side: number): [number, number, number][] => [0, 0.5, 1].map((k) => { const t = from + side * k * (Math.PI / 4); return [Math.sin(t) * r + (a - r) * Math.sign(Math.sin(t) || -side), a - r + Math.cos(t) * r, 0]; });
  const left = arc(-Math.PI / 4, 1), right = arc(Math.PI / 4, -1).reverse(), flat = [-0.6, -0.3, 0, 0.3, 0.6].map((k): [number, number, number] => [k * a, a, 0]);
  const all = [...left, ...flat, ...right]; let long = 0; all.forEach((p, i) => { if (i) long += Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]); p[2] = long; }); for (const p of all) p[2] /= long;
  return all;
}

function shape(which: 0 | 1): THREE.BufferGeometry {
  const [w, h] = CAN, at: number[] = [], uv: number[] = [], index: number[] = [], pic = row(which), line = outline(w, 0.022), dents = DENTS[which];
  const put = (x: number, y: number, z: number, u: number, v: number): number => {
    let X = x, Y = y, Z = z;
    for (const d of dents) { const far = Math.hypot(x - d.at[0], y - d.at[1], z - d.at[2]) / d.wide; if (far < 1) { const k = d.deep * (1 - far * far) ** 2; X += d.in[0] * k; Y += d.in[1] * k; Z += d.in[2] * k; } }
    at.push(X, Y - h - UP, Z); uv.push(u, 1 - v); return at.length / 3 - 1;
  };
  // the sides, with a rolled rim above and below. Each row: how high, and how far it stands out
  const rows: [number, number][] = [[0, 0.98], [0.002, 1.03], [0.012, 1.03], [0.016, 1], ...[0.05, 0.085, 0.12, 0.155, 0.19, 0.225, 0.26, 0.295, 0.325].map((y): [number, number] => [y, 0.99]), [h - 0.016, 1], [h - 0.012, 1.03], [h - 0.002, 1.03], [h, 0.98]];
  [pic.label, pic.side, pic.label, pic.back].forEach(([u0, u1, v0, v1], s) => {
    const c = Math.cos(s * Math.PI / 2), n = Math.sin(s * Math.PI / 2), first = at.length / 3, m = line.length;
    for (const [y, out] of rows) for (const [x, z, k] of line) put((x * c + z * n) * out, y, (z * c - x * n) * out, u0 + (u1 - u0) * k, v1 + (v0 - v1) * (y / h));
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < m; i++) { const a = first + j * m + i; index.push(a, a + 1, a + m + 1, a, a + m + 1, a + m); }
  });
  // lid and foot lie a little inside their rims
  const flat = ([u0, u1, v0, v1]: Cell, y: number, sink: number, up: boolean): void => {
    const N = 6, first = at.length / 3, a = w / 2 - 0.004;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = i / N * 2 - 1, z = j / N * 2 - 1, edge = Math.max(Math.abs(x), Math.abs(z)) === 1, corner = Math.abs(x) === 1 && Math.abs(z) === 1 ? 0.95 : 1; put(x * a * corner, y + (edge ? 0 : sink), z * a * corner, u0 + (u1 - u0) * i / N, v0 + (v1 - v0) * j / N); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = first + j * (N + 1) + i, q = p + N + 1; if (up) index.push(p, q, q + 1, p, q + 1, p + 1); else index.push(p, q + 1, q, p, p + 1, q + 1); }
  };
  flat(pic.lid, h, -0.008, true); flat(pic.base, 0, 0.008, false);
  // the spout with its cap, the bail and the two ears it hangs in: all bare tin, out of the middle of the lid's picture
  const [u0, u1, v0, v1] = pic.lid, tin = (g: THREE.BufferGeometry): void => { const first = at.length / 3, p = g.attributes.position, i = g.index!, t = g.attributes.uv; for (let k = 0; k < p.count; k++) { at.push(p.getX(k), p.getY(k), p.getZ(k)); uv.push(u0 + (u1 - u0) * (0.3 + 0.3 * t.getX(k)), 1 - v0 - (v1 - v0) * (0.35 + 0.3 * t.getY(k))); } for (let k = 0; k < i.count; k++) index.push(first + i.getX(k)); g.dispose(); };
  const lathe = (pts: number[][], x: number, z: number, lean: number): void => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 12); g.rotateZ(-lean); g.translate(x, -UP - 0.006, z); tin(g); };
  if (which) lathe([[0.03, 0], [0.028, 0.008], [0.018, 0.026], [0.016, 0.05], [0.022, 0.05], [0.022, 0.064], [0.0001, 0.066]], 0.075, 0.072, 0.35); else lathe([[0.036, 0], [0.034, 0.014], [0.039, 0.014], [0.039, 0.032], [0.034, 0.036], [0.0001, 0.036]], 0.07, 0.068, 0);
  const foot = -UP - 0.004, bail = new THREE.CatmullRomCurve3([[-0.098, foot + 0.012, 0], [-0.1, foot + 0.05, which ? 0.004 : -0.003], [-0.07, -0.022, 0], [-0.022, -0.002, 0], [0, 0, 0], [0.022, -0.002, 0], [0.07, which ? -0.026 : -0.02, 0], [0.1, foot + 0.05, which ? -0.005 : 0.003], [0.098, foot + 0.012, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  tin(new THREE.TubeGeometry(bail, 22, 0.0048, 6));
  for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(0.013, 0.0045, 5, 9); g.rotateY(Math.PI / 2); g.translate(s * 0.098, foot + 0.008, 0); tin(g); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  // where two sides meet, one normal for both, so that no edge shows down the corner
  const n = g.attributes.normal, same = new Map<string, number[]>(), sides = 4 * rows.length * line.length;
  for (let i = 0; i < sides; i++) { const k = [0, 1, 2].map((c) => Math.round(at[i * 3 + c] * 1e4)).join(); (same.get(k) ?? same.set(k, []).get(k)!).push(i); }
  const v = new THREE.Vector3(), a = new THREE.Vector3(); for (const l of same.values()) if (l.length > 1) { v.set(0, 0, 0); for (const i of l) v.add(a.fromBufferAttribute(n, i)); v.normalize(); for (const i of l) n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

let skin: THREE.MeshStandardNodeMaterial | null = null;
function tinned(): THREE.MeshStandardNodeMaterial {
  if (skin) return skin;
  skin = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.2 });
  if (typeof document !== 'undefined') { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; skin.map = t; } else skin.color.set(0x4f7d86);
  return skin;
}

/** One of the two, upright; its origin is where the rope is tied, .11 m over the middle of its lid. 0 has a crane on it, 1 a lotus; they differ in their dents, spouts and blue too */
export function tinCan(which: 0 | 1, name: string): THREE.Group {
  const o = new THREE.Group(), m = new THREE.Mesh(shape(which), tinned()); m.castShadow = m.receiveShadow = true; m.name = name; o.name = name; o.add(m); return o;
}
