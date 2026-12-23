// What the looks carry (index.ts), as made things: up out of the fist (+y), the edge or the working side to +z, as long as what the kind carries whose blows
// they are struck with. Each is one painted mesh.
import * as THREE from 'three/webgpu';
import { flat, HARD, made, METAL, part, ring, worn, type Tint } from '../clips/gear';

export const rod = (r0: number, r1: number, l: number, n = 10, m = 1): THREE.BufferGeometry => new THREE.CylinderGeometry(r0, r1, l, n, m);
export const named = (m: THREE.Mesh, name: string, s: number): THREE.Mesh => { m.name = name; m.scale.setScalar(s); return m; };
/** a wooden shaft, pale where the hands run */
export const shaft = (dark: number, pale: number): Tint => { const a = new THREE.Color(dark), b = new THREE.Color(pale); return (x, y, z, o) => { o.copy(a).lerp(b, Math.min(1, 0.55 * worn(x * 50 + z * 40 + 5, y * 5 + 6) + 0.5 * Math.exp(-((y / 0.2) ** 2)) + 0.4 * Math.exp(-(((y - 0.6) / 0.28) ** 2)))); }; };
/** a flat blade out of its outline (x across, y along), so thick, ground to a bright edge where `edge` says 1 */
function blade(points: readonly (readonly [number, number])[], thick: number, iron: number, bright: number, edge: (x: number, y: number) => number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: thick * 0.4, bevelEnabled: true, bevelThickness: thick * 0.3, bevelSize: thick * 0.7, bevelSegments: 1, curveSegments: 6 }), a = new THREE.Color(iron), b = new THREE.Color(bright);
  g.translate(0, 0, -thick * 0.2); return part(g, (x, y, _z, o) => { o.copy(a).multiplyScalar(0.85 + 0.3 * worn(x * 60 + 7, y * 40 + 7)).lerp(b, Math.min(1, Math.max(0, edge(x, y)))); });
}

/** what is flat stands on its edge as he holds it level: so it is seen from his side as well */
const onEdge = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(Math.PI / 2);
/** a gardener's long shears: an ash pole as a spear's, and at its end two broad crescent blades, open, on one bolt; the line that shuts them runs down the pole */
export function shears(s: number): THREE.Mesh {
  const crescent: [number, number][] = []; for (let i = 0; i <= 10; i++) { const u = i / 10; crescent.push([0.012 + 0.072 * Math.sin(u * Math.PI * 0.62), -0.03 + 0.37 * u]); } for (let i = 10; i >= 0; i--) { const u = i / 10; crescent.push([-0.018 + 0.052 * Math.sin(u * Math.PI * 0.62) * u, -0.03 + 0.35 * u]); }
  const half = (d: 1 | -1): THREE.BufferGeometry => { const g = blade(crescent, 0.009, 0x4b5154, 0xdfe6e6, (x, y) => (y > 0.03 ? 1.15 - (x - (-0.018 + 0.052 * Math.sin((y + 0.03) / 0.35 * Math.PI * 0.62) * (y + 0.03) / 0.35)) * 42 : 0)); if (d < 0) g.rotateY(Math.PI); g.rotateZ(-0.24 * d); g.translate(0, 1.25, 0.006 * d); return g; };
  const line = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, 1.21], [0.034, 1.02], [0.022, 0.72], [0.021, 0.36]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 10, 0.0032, 5);
  return named(made([
    part(rod(0.0145, 0.017, 1.98, 10, 6), shaft(0x6b4a2c, 0xb8935f), [0, 0.24, 0]), onEdge(half(1)), onEdge(half(-1)), part(rod(0.016, 0.016, 0.034, 12), flat(0xc8a04c), [0, 1.25, 0], [0, 0, Math.PI / 2]),
    part(ring([[0.0155, 1.08], [0.021, 1.085], [0.021, 1.2], [0.012, 1.24], [0.001, 1.24]], 10), flat(0x3a3f42)), part(line, flat(0xd8cfb4)), part(new THREE.TorusGeometry(0.017, 0.004, 5, 12), flat(0x3a3f42), [0.022, 0.35, 0], [0, 0, 0]),
    part(ring([[0.001, -0.78], [0.013, -0.775], [0.0215, -0.74], [0.0205, -0.66], [0.017, -0.655]], 10), flat(0x3a3f42)),
  ], METAL), 'shears', s);
}
/** a digger's: a long narrow blade with a step for the foot, worn bright at its mouth, a straight shaft, a cross grip at its end */
export function spade(s: number): THREE.Mesh {
  const mouth = 0x565656, out: [number, number][] = [[-0.062, 0], [-0.066, 0.2], [-0.058, 0.31], [-0.034, 0.375], [0, 0.395], [0.034, 0.375], [0.058, 0.31], [0.066, 0.2], [0.062, 0], [0.018, -0.03], [-0.018, -0.03]];
  const g = blade(out, 0.008, mouth, 0xd9d6cc, (x, y) => (y - 0.24) * 5 + Math.abs(x) * 4 - 0.12), p = g.attributes.position as THREE.BufferAttribute;
  // (it is dished: its two sides stand a little forward)
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 4.2 * p.getX(i) ** 2); g.computeVertexNormals(); onEdge(g.translate(0, 1.2, 0));
  return named(made([
    part(rod(0.0155, 0.0175, 1.86, 10, 6), shaft(0x54402c, 0xa38a63), [0, 0.24, 0]), g, part(ring([[0.0165, 0.98], [0.0215, 0.985], [0.0225, 1.17], [0.016, 1.26], [0.004, 1.34]], 10), flat(0x4a4a4a)),
    ...[-1, 1].map((x) => part(new THREE.BoxGeometry(0.026, 0.012, 0.046), flat(0x6e6c68), [0.01, 1.198, x * 0.042])), part(new THREE.CapsuleGeometry(0.0155, 0.12, 3, 8), shaft(0x54402c, 0xa38a63), [0, -0.7, 0], [0, 0, Math.PI / 2]), part(ring([[0.0175, -0.69], [0.022, -0.685], [0.021, -0.6], [0.0178, -0.595]], 10), flat(0x4a4a4a)),
  ], METAL), 'spade', s);
}
/** a doorman's umbrella, shut and strapped: a bent wooden handle under the fist, bronze at the collar, green silk in eight folds, a steel point as far out as a sword's */
export function umbrella(s: number): THREE.Mesh {
  const silk = new THREE.Color(0x1d3d30), light = new THREE.Color(0x4a7a63), n = 32, ys = [0.1, 0.108, 0.16, 0.24, 0.3, 0.312, 0.324, 0.44, 0.58, 0.7, 0.712], rs = [0.017, 0.032, 0.041, 0.037, 0.0325, 0.029, 0.0325, 0.029, 0.021, 0.0125, 0.008], g = new THREE.CylinderGeometry(1, 1, 1, n, ys.length - 1, true), p = g.attributes.position as THREE.BufferAttribute;
  // (eight folds, each wound round over the next)
  for (let i = 0; i < p.count; i++) { const row = ys.length - 1 - Math.floor(i / (n + 1)), a = Math.atan2(p.getX(i), p.getZ(i)), y = ys[row]!, f = ((a / (Math.PI * 2) + y * 0.5) * 8 % 1 + 1) % 1, r = rs[row]! * (0.8 + 0.26 * f); p.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r); } g.computeVertexNormals();
  const crook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.085, 0], [0, 0], [-0.075, 0], [-0.112, 0.012], [-0.13, 0.04], [-0.118, 0.07], [-0.092, 0.08]].map(([y, z]) => new THREE.Vector3(0, y, z))), 22, 0.0135, 9);
  return named(made([
    part(g, (x, y, z, o) => { const f = ((Math.atan2(x, z) / (Math.PI * 2) + y * 0.5) * 8 % 1 + 1) % 1; o.copy(silk).lerp(light, Math.max(0, f - 0.55) * 1.7); if (Math.abs(y - 0.312) < 0.012) o.set(0xa8793a); }),
    part(crook, shaft(0x3d2312, 0x8a5a30)), part(new THREE.SphereGeometry(0.0155, 9, 6), flat(0xa8793a), [0, -0.09, 0.082]), part(ring([[0.0145, 0.07], [0.0185, 0.074], [0.0185, 0.098], [0.0145, 0.102]], 12), flat(0xa8793a)), part(rod(0.0028, 0.0075, 0.12, 8), flat(0xc9d0d2), [0, 0.765, 0]),
  ], HARD), 'umbrella', s);
}
/** a fitter's wheel spanner: a flat forged bar, a ring as wide as a hand with its six sided hole, an open jaw at the other end, under the fist */
export function spanner(s: number): THREE.Mesh {
  const iron = new THREE.Color(0x777d80), bright = new THREE.Color(0xd2d7d6), dark = new THREE.Color(0x33373a), steel: Tint = (x, y, z, o) => { o.copy(iron).lerp(dark, 0.5 * worn(x * 40 + 6, y * 30 + 6)).lerp(bright, Math.max(0, Math.hypot(x, y - 0.49) < 0.05 ? 0.5 : 0) + 0.3 * worn(x * 90 + z * 80 + 3, y * 7 + 3) ** 2); };
  const head = new THREE.Shape(), hole = new THREE.Path(); head.absarc(0, 0.49, 0.078, 0, Math.PI * 2, false); for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.045, y = 0.49 + Math.sin(a) * 0.045; if (i) hole.lineTo(x, y); else hole.moveTo(x, y); } head.holes.push(hole);
  const jaw = new THREE.Shape(); jaw.moveTo(-0.02, -0.1); jaw.lineTo(-0.05, -0.135); jaw.lineTo(-0.045, -0.195); jaw.lineTo(-0.024, -0.2); jaw.lineTo(-0.022, -0.155); jaw.lineTo(0.022, -0.155); jaw.lineTo(0.024, -0.2); jaw.lineTo(0.045, -0.195); jaw.lineTo(0.05, -0.135); jaw.lineTo(0.02, -0.1); jaw.closePath();
  const slab = (shape: THREE.Shape, d: number, curveSegments = 10): THREE.BufferGeometry => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments }).translate(0, 0, -d / 2).rotateY(Math.PI / 2);
  return named(made([part(slab(head, 0.026), steel), part(slab(jaw, 0.016), steel), part(new THREE.BoxGeometry(0.019, 0.42, 0.036), steel, [0, 0.21, 0]), part(rod(0.0165, 0.0165, 0.19, 10), flat(0x26282b), [0, 0, 0], [0, 0, 0]), part(rod(0.0185, 0.0185, 0.012, 10), flat(0xd9a520), [0, 0.1, 0])], METAL), 'spanner', s);
}
