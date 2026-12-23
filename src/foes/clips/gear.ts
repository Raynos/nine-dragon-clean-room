// What a foe carries, as made things and not as boxes: the company's shield, the toll men's gun, the dockers' hook. Each is one
// painted mesh (the shield has its pane besides), so a man costs one draw more, or two. For things.ts, which puts them in his hands.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Tint = (x: number, y: number, z: number, out: THREE.Color) => void;
export const flat = (h: number): Tint => { const c = new THREE.Color(h); return (_x, _y, _z, o) => { o.copy(c); }; };
/** a piece of it, in its place and in its colour */
export function part(g: THREE.BufferGeometry, tint: Tint, at: readonly [number, number, number] = [0, 0, 0], turn: readonly [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  const o = g.index ? g.toNonIndexed() : g, p = o.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { tint(p.getX(i), p.getY(i), p.getZ(i), k); k.toArray(c, i * 3); }
  o.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const n of Object.keys(o.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') o.deleteAttribute(n);
  return o.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
}
export const HARD = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12 }), METAL = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6 });
const PANE = new THREE.MeshStandardNodeMaterial({ color: 0x5f7a86, roughness: 0.12, metalness: 0.35 });
export const made = (parts: THREE.BufferGeometry[], m: THREE.Material): THREE.Mesh => { const mesh = new THREE.Mesh(mergeGeometries(parts), m); mesh.castShadow = mesh.receiveShadow = true; return mesh; };
/** the same dents and scratches on every one of its kind */
const noise = (x: number, y: number): number => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export const worn = (x: number, y: number): number => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; return (noise(a, b) * (1 - u) + noise(a + 1, b) * u) * (1 - v) + (noise(a, b + 1) * (1 - u) + noise(a + 1, b + 1) * u) * v; };

/** its half width and half height (m): what the fight and the clips count with */
export const SHIELD = { x: 0.28, y: 0.49 } as const;
/** how far it bows out in front of him at x (m) */
const bow = (x: number): number => 0.06 * (1 - (x / SHIELD.x) ** 2);
/** a bent plate with round corners: its middle at (cx, cy), `off` in front of the shield's own face, so thick */
function plate(cx: number, cy: number, hx: number, hy: number, off: number, thick: number, corner: number, tint: Tint, nx: number, ny: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], edge: number[] = [], w = nx + 1;
  for (const z of [off, off - thick]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    let x = (i / nx * 2 - 1) * hx, y = (j / ny * 2 - 1) * hy; const dx = Math.abs(x) - (hx - corner), dy = Math.abs(y) - (hy - corner);
    if (dx > 0 && dy > 0) { const k = Math.max(dx, dy) / Math.hypot(dx, dy); x = Math.sign(x) * (hx - corner + dx * k); y = Math.sign(y) * (hy - corner + dy * k); }
    pos.push(cx + x, cy + y, bow(cx + x) + z);
  }
  const n = w * (ny + 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * w + i; idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w, n + a, n + a + w + 1, n + a + 1, n + a, n + a + w, n + a + w + 1); }
  for (let i = 0; i < nx; i++) edge.push(i); for (let j = 0; j < ny; j++) edge.push(j * w + nx); for (let i = nx; i > 0; i--) edge.push(ny * w + i); for (let j = ny; j > 0; j--) edge.push(j * w);
  const first = pos.length / 3; for (const e of edge) pos.push(pos[e * 3], pos[e * 3 + 1], pos[e * 3 + 2]); for (const e of edge) pos.push(pos[(n + e) * 3], pos[(n + e) * 3 + 1], pos[(n + e) * 3 + 2]);
  for (let i = 0; i < edge.length; i++) { const a = first + i, b = first + (i + 1) % edge.length, m = edge.length; idx.push(a, a + m, b, b, a + m, b + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return part(g, tint);
}
/** The company's: slate, bent round the man behind it, a thick black rim rubbed bare below, a barred slot to look through, a pale band across. Its origin is its middle, in the plane of its edges; it bows out along +z */
export function shield(s: number): THREE.Mesh {
  const body = new THREE.Color(0x47535f), bare = new THREE.Color(0xa3a9ab), dirt = new THREE.Color(0x4b4236), black = new THREE.Color(0x17191c), pale = new THREE.Color(0xe9eeee), { x: X, y: Y } = SHIELD;
  const paint: Tint = (x, y, z, o) => {
    o.copy(body).multiplyScalar(0.84 + 0.3 * worn(x * 9 + 40, y * 9 + 40));
    // long scratches across it, and mud from the ground up
    const cut = worn(x * 5 + y * 26 + 70, y * 4 + 9); if (cut > 0.78) o.lerp(bare, (cut - 0.78) * 2.2);
    o.lerp(dirt, 0.75 * Math.max(0, Math.min(1, (-0.2 - y) / 0.28)) * (0.35 + 0.65 * worn(x * 14 + 5, y * 11 + 5))); if (z < 0.004 + bow(x) - 0.004) o.lerp(black, 0.45);
  };
  const rim: Tint = (x, y, _z, o) => { o.copy(black).lerp(bare, Math.max(0, (y < -0.4 ? 0.55 : 0.18) * (worn(x * 22 + 8, y * 22 + 8) - 0.45) * 2)); };
  const band: Tint = (x, y, _z, o) => { o.copy(pale).multiplyScalar(0.78 + 0.22 * worn(x * 20 + 3, y * 30 + 3)); };
  const parts = [
    plate(0, 0, X, Y, 0.002, 0.016, 0.06, rim, 10, 12), plate(0, 0, X - 0.018, Y - 0.018, 0.008, 0.012, 0.05, paint, 12, 22),
    // the slot's frame, its two bars, the band, a rib over and under the hand
    plate(0, 0.27, 0.185, 0.07, 0.017, 0.012, 0.02, flat(0x202327), 8, 2), plate(0, -0.06, X - 0.02, 0.03, 0.011, 0.006, 0.004, band, 10, 1),
    ...[0.12, -0.2].map((y) => plate(0, y, X - 0.05, 0.011, 0.016, 0.01, 0.008, paint, 10, 1)),
  ];
  for (const x of [-0.062, 0.062]) parts.push(part(new THREE.CylinderGeometry(0.006, 0.006, 0.13, 6), flat(0x2b2f34), [x, 0.27, bow(x) + 0.024]));
  for (const [x, y] of [[-0.168, 0.325], [0.168, 0.325], [-0.168, 0.215], [0.168, 0.215], [-0.09, 0.03], [0.09, 0.03], [-0.09, -0.13], [0.09, -0.13]]) parts.push(part(new THREE.CylinderGeometry(0.009, 0.011, 0.01, 8), flat(0xa3a9ab), [x, y, bow(x) + 0.018], [Math.PI / 2, 0, 0]));
  // behind it: a pad for the forearm, and the two straps
  parts.push(part(new THREE.BoxGeometry(0.2, 0.13, 0.022), flat(0x23262a), [0, -0.02, 0.034])); for (const x of [-0.06, 0.07]) parts.push(part(new THREE.TorusGeometry(0.048, 0.007, 5, 10, Math.PI), flat(0x2f2a24), [x, -0.02, 0.024], [-Math.PI / 2, Math.PI / 2, 0]));
  const mesh = made(parts, HARD), pane = new THREE.Mesh(plate(0, 0.27, 0.165, 0.05, 0.0195, 0.004, 0.012, flat(0xffffff), 8, 1), PANE);
  pane.receiveShadow = true; mesh.add(pane); mesh.scale.setScalar(s); mesh.name = 'shield';
  return mesh;
}

export const ring = (pts: readonly (readonly [number, number])[], seg = 14): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
/** The toll men's: a wide pipe with a mouth like a horn, bound with brass, broken open at a hinge, a worn stock. It points up out of the fist (+y) */
export function tollGun(s: number): THREE.Mesh {
  const iron = new THREE.Color(0x3a3c3f), bright = new THREE.Color(0x8e8b84), wood = new THREE.Color(0x5b3419), hand = new THREE.Color(0x8a5a30);
  const steel: Tint = (x, y, z, o) => { o.copy(iron).lerp(bright, 0.5 * worn(Math.atan2(z, x) * 3 + 9, y * 24 + 4) ** 2 + (y > 0.72 ? 0.35 : 0)); }, stockTint: Tint = (x, y, z, o) => { o.copy(wood).lerp(hand, Math.max(0, worn(x * 30 + 4, y * 14 + 4) - 0.3)).multiplyScalar(0.85 + 0.3 * worn(z * 60 + 7, y * 5 + 7)); }, brass = flat(0xb08637);
  const stock = new THREE.Shape(); stock.moveTo(0.022, 0.06); stock.lineTo(0.026, -0.03); stock.quadraticCurveTo(0.03, -0.09, 0.052, -0.14); stock.lineTo(0.07, -0.35); stock.lineTo(-0.042, -0.36); stock.quadraticCurveTo(-0.036, -0.2, -0.014, -0.12); stock.quadraticCurveTo(-0.026, -0.06, -0.022, 0.06);
  const butt = new THREE.ExtrudeGeometry(stock, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelSegments: 2, curveSegments: 5 }); butt.translate(0, 0, -0.013); butt.rotateY(-Math.PI / 2);
  const mesh = made([
    part(ring([[0.001, 0.0], [0.031, 0.0], [0.033, 0.03], [0.034, 0.12], [0.03, 0.14], [0.029, 0.6], [0.031, 0.66], [0.043, 0.72], [0.056, 0.752], [0.058, 0.76], [0.05, 0.758], [0.034, 0.7], [0.022, 0.6], [0.001, 0.56]], 16), steel),
    ...[0.15, 0.36, 0.61].map((y) => part(ring([[0.03, -0.012], [0.0355, -0.01], [0.0355, 0.01], [0.03, 0.012]]), brass, [0, y, 0])),
    part(butt, stockTint), part(new THREE.BoxGeometry(0.036, 0.09, 0.066), steel, [0, 0.035, -0.002]), part(new THREE.CylinderGeometry(0.012, 0.012, 0.062, 10), brass, [0, 0.075, 0.034], [0, 0, Math.PI / 2]),
    // the wood under the barrel, the hammer, the guard round the trigger, the plate on the butt
    part(new THREE.CapsuleGeometry(0.021, 0.16, 3, 8), stockTint, [0, 0.27, 0.024]), part(new THREE.CapsuleGeometry(0.007, 0.03, 2, 6), steel, [0, 0.0, -0.047], [0.7, 0, 0]), part(new THREE.TorusGeometry(0.026, 0.0045, 5, 12, Math.PI), brass, [0, -0.012, 0.03], [0, Math.PI / 2, 0.0]), part(new THREE.BoxGeometry(0.03, 0.01, 0.118), brass, [0, -0.36, 0.014], [0.09, 0, 0]),
  ], METAL);
  mesh.scale.setScalar(s); mesh.name = 'toll-gun'; return mesh;
}
/** a docker's hand hook: a wooden grip across, a bent iron with a point. Hangs down from its origin */
export function hook(s: number): THREE.Mesh {
  const line = new THREE.CatmullRomCurve3([[0, 0], [0, -0.05], [0, -0.1], ...Array.from({ length: 7 }, (_, i) => { const a = ((i + 1) / 7) * 4; return [0.042 - 0.042 * Math.cos(a), -0.1 - 0.042 * Math.sin(a)]; })].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const mesh = made([part(new THREE.TubeGeometry(line, 20, 0.0062, 7), flat(0x8b8a86)), part(new THREE.CapsuleGeometry(0.014, 0.085, 3, 8), flat(0x6d4524), [0, 0, 0], [0, 0, Math.PI / 2])], METAL);
  mesh.scale.setScalar(s); mesh.name = 'hook'; return mesh;
}
/** a rigger's pipe wrench, up out of the fist (+y): a ribbed red grip, a flat shank, a fixed jaw and one that slides, with teeth between them, a knurled nut */
export function wrench(s: number): THREE.Mesh {
  const iron = flat(0x6f7476), bare = flat(0xb4b8b8), red = flat(0x8f2a1c), teeth = Array.from({ length: 5 }, (_, i) => part(new THREE.BoxGeometry(0.02, 0.005, 0.008), bare, [0, 0.352, 0.012 + i * 0.013], [0.5, 0, 0]));
  const mesh = made([
    part(new THREE.CapsuleGeometry(0.0145, 0.15, 3, 8), red, [0, 0.0, 0]), part(new THREE.BoxGeometry(0.016, 0.24, 0.03), iron, [0, 0.19, 0]), part(new THREE.TorusGeometry(0.011, 0.0045, 5, 12), iron, [0, -0.098, 0], [0, Math.PI / 2, 0]),
    part(new THREE.BoxGeometry(0.026, 0.05, 0.05), iron, [0, 0.318, 0.004]), part(new THREE.BoxGeometry(0.026, 0.024, 0.085), iron, [0, 0.336, 0.034]), ...teeth,
    part(new THREE.CylinderGeometry(0.019, 0.019, 0.026, 12), bare, [0, 0.288, -0.004]), part(new THREE.BoxGeometry(0.014, 0.15, 0.018), iron, [0, 0.365, -0.022]), part(new THREE.BoxGeometry(0.024, 0.026, 0.09), iron, [0, 0.428, 0.018]), part(new THREE.BoxGeometry(0.022, 0.03, 0.022), iron, [0, 0.41, 0.056], [0.3, 0, 0]),
  ], METAL);
  mesh.scale.setScalar(s); mesh.name = 'wrench'; return mesh;
}
/** the company's carbine, up out of the fist (+y): a matt body with a rail, a slotted shroud, a magazine, a skeleton stock, a tube of glass on top */
export function carbine(s: number): THREE.Mesh {
  const matt = flat(0x25292e), dark = flat(0x15181b), pale = flat(0x59626a), box = (x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(x, y, z);
  const mesh = made([
    part(box(0.042, 0.26, 0.062), matt, [0, 0.07, 0.006]), part(box(0.034, 0.2, 0.05), dark, [0, 0.3, 0.006]), part(box(0.018, 0.4, 0.012), pale, [0, 0.15, -0.034]),
    ...[0.24, 0.29, 0.34].flatMap((y) => [1, -1].map((x) => part(box(0.006, 0.026, 0.018), pale, [x * 0.017, y, 0.006]))),
    part(new THREE.CylinderGeometry(0.0095, 0.011, 0.2, 10), dark, [0, 0.48, 0]), part(new THREE.CylinderGeometry(0.0165, 0.0165, 0.07, 10), matt, [0, 0.6, 0]),
    // the magazine forward of the trigger, the grip in the fist, the stock's two bars and its shoe
    part(box(0.026, 0.056, 0.13), dark, [0, 0.13, 0.085], [-0.18, 0, 0]), part(box(0.03, 0.044, 0.09), dark, [0, 0, 0.055], [0.3, 0, 0]), part(new THREE.TorusGeometry(0.024, 0.004, 5, 10, Math.PI), matt, [0, 0.055, 0.037], [0, Math.PI / 2, 0]),
    part(box(0.016, 0.2, 0.014), matt, [0, -0.155, -0.012]), part(box(0.014, 0.19, 0.012), matt, [0, -0.15, 0.042], [0.12, 0, 0]), part(box(0.032, 0.026, 0.12), dark, [0, -0.262, 0.024]),
    part(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 12), dark, [0, 0.12, -0.062]), part(new THREE.CylinderGeometry(0.0145, 0.0145, 0.114, 12), flat(0x6fa8b8), [0, 0.12, -0.062]),
  ], METAL);
  mesh.scale.setScalar(s); mesh.name = 'carbine'; return mesh;
}
/** the marksman's: very long and thin, up out of the fist (+y): a bare barrel with a brake at its end, a wooden fore-end, a big glass on top, a cheek rest, two legs folded under it */
export function longRifle(s: number): THREE.Mesh {
  const matt = flat(0x25292e), dark = flat(0x15181b), pale = flat(0x59626a), wood = flat(0x5b3c25), glass = flat(0x7fb4c6), box = (x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(x, y, z), rod = (r0: number, r1: number, l: number, n = 12): THREE.BufferGeometry => new THREE.CylinderGeometry(r0, r1, l, n);
  const mesh = made([
    part(box(0.036, 0.22, 0.05), matt, [0, 0.11, 0]), part(new THREE.CapsuleGeometry(0.021, 0.24, 4, 10), wood, [0, 0.35, 0.008]), part(rod(0.0085, 0.0125, 0.52), dark, [0, 0.66, -0.006]), part(rod(0.0165, 0.0165, 0.075), matt, [0, 0.912, -0.006]),
    ...[0.89, 0.91, 0.93].map((y) => part(rod(0.0172, 0.0172, 0.006), dark, [0, y, -0.006])), part(box(0.02, 0.014, 0.012), pale, [0, 0.86, -0.024]),
    // the glass on its two rings, wide in front
    part(rod(0.0165, 0.0165, 0.2, 14), dark, [0, 0.13, -0.062]), part(rod(0.027, 0.0165, 0.06, 16), dark, [0, 0.258, -0.062]), part(rod(0.024, 0.024, 0.062, 16), glass, [0, 0.259, -0.062]), part(rod(0.0215, 0.0165, 0.04, 14), dark, [0, 0.012, -0.062]), ...[0.08, 0.19].map((y) => part(box(0.012, 0.018, 0.034), pale, [0, y, -0.036])), part(rod(0.011, 0.011, 0.05, 10), pale, [0, 0.135, -0.062], [0, 0, Math.PI / 2]),
    // the bolt and its ball, the short magazine, the trigger's bow, the grip
    part(rod(0.005, 0.005, 0.05, 6), pale, [-0.034, 0.05, 0.004], [0, 0, Math.PI / 2 - 0.4]), part(new THREE.SphereGeometry(0.01, 8, 6), pale, [-0.058, 0.04, 0.004]), part(box(0.026, 0.07, 0.05), dark, [0, 0.12, 0.045]), part(new THREE.TorusGeometry(0.022, 0.0036, 5, 10, Math.PI), matt, [0, 0.055, 0.03], [0, Math.PI / 2, 0]), part(box(0.03, 0.046, 0.09), wood, [0, -0.006, 0.05], [0.35, 0, 0]),
    // the stock with a hole for the thumb: two bars, the cheek rest, the rubber shoe
    part(box(0.03, 0.26, 0.026), wood, [0, -0.13, -0.006]), part(box(0.026, 0.19, 0.022), wood, [0, -0.2, 0.05], [0.2, 0, 0]), part(box(0.036, 0.12, 0.03), matt, [0, -0.13, -0.028]), part(box(0.034, 0.03, 0.12), dark, [0, -0.33, 0.03]), part(box(0.03, 0.08, 0.1), wood, [0, -0.285, 0.026]),
    ...[-1, 1].flatMap((x) => [part(rod(0.0048, 0.006, 0.23, 6), pale, [x * 0.015, 0.6, 0.024], [0.04, 0, x * 0.03]), part(box(0.012, 0.012, 0.016), dark, [x * 0.019, 0.715, 0.026])]), part(box(0.04, 0.024, 0.026), matt, [0, 0.485, 0.02]),
  ], METAL);
  mesh.scale.setScalar(s); mesh.name = 'long-rifle'; return mesh;
}
/** a spear, up out of the fist (+y): an ash shaft worn pale where the hands run, a bound socket, a leaf blade with a ridge, a red tassel, an iron foot */
export function spear(s: number): THREE.Mesh {
  const ash = new THREE.Color(0x6d4a2b), pale = new THREE.Color(0xa98356), shaft: Tint = (x, y, z, o) => { o.copy(ash).lerp(pale, Math.max(0, worn(x * 40 + 3, y * 5 + 6)) * 0.6 * Math.exp(-(((y - 0.25) / 0.5) ** 2)) + 0.1); };
  const leaf = new THREE.Shape(); leaf.moveTo(0, 0.25); leaf.quadraticCurveTo(0.032, 0.12, 0.027, 0.055); leaf.quadraticCurveTo(0.022, 0.015, 0.008, 0); leaf.lineTo(-0.008, 0); leaf.quadraticCurveTo(-0.022, 0.015, -0.027, 0.055); leaf.quadraticCurveTo(-0.032, 0.12, 0, 0.25);
  const blade = new THREE.ExtrudeGeometry(leaf, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.0035, bevelSize: 0.004, bevelSegments: 1, curveSegments: 6 }); blade.translate(0, 0, -0.001);
  const mesh = made([
    part(new THREE.CylinderGeometry(0.0145, 0.017, 2.04, 10, 6), shaft, [0, 0.3, 0]), part(blade, flat(0xb9bfc0), [0, 1.36, 0]), part(new THREE.CylinderGeometry(0.0035, 0.007, 0.2, 5), flat(0x8b9092), [0, 1.44, 0]),
    part(ring([[0.0155, 1.22], [0.019, 1.225], [0.018, 1.3], [0.011, 1.375], [0.001, 1.38]], 10), flat(0x6a6d6e)), part(ring([[0.001, -0.75], [0.008, -0.745], [0.02, -0.69], [0.019, -0.64], [0.016, -0.638]], 10), flat(0x6a6d6e)),
    part(ring([[0.017, 1.24], [0.026, 1.235], [0.037, 1.2], [0.041, 1.13], [0.034, 1.085], [0.017, 1.1]], 12), (x, y, z, o) => { o.set(0x9a2a1e).multiplyScalar(0.7 + 0.35 * Math.abs(Math.sin(Math.atan2(z, x) * 9))); }),
  ], METAL);
  mesh.scale.setScalar(s); mesh.name = 'spear'; return mesh;
}
/** a river pike, up out of the fist (+y), 2.6 m with 0.9 m of it behind the hand: a plain pole gone grey from water, an iron shoe, a spike with a small hook beside it, for pushing driftwood off a gate and pulling it back */
export function pike(s: number): THREE.Mesh {
  const wet = new THREE.Color(0x57493a), dry = new THREE.Color(0x9a8a70), iron = new THREE.Color(0x4d5052), rust = new THREE.Color(0x74452b), bright = new THREE.Color(0xc3c8c8);
  const pole: Tint = (x, y, z, o) => { const hands = Math.exp(-((y / 0.22) ** 2)) + Math.exp(-(((y - 0.62) / 0.3) ** 2)); o.copy(wet).lerp(dry, Math.min(1, 0.55 * worn(x * 60 + z * 40 + 5, y * 4 + 6) + 0.4 * hands)); }, metal: Tint = (x, y, z, o) => { o.copy(iron).lerp(rust, 0.65 * Math.max(0, worn(x * 50 + z * 50 + 9, y * 26 + 4) - 0.35)); }, tip: Tint = (x, y, z, o) => { metal(x, y, z, o); o.lerp(bright, Math.max(0, Math.min(1, (y - 0.03) / 0.09))); };
  const hooked = new THREE.CatmullRomCurve3([[0.004, 1.43, 0], [0.026, 1.452, 0], [0.056, 1.462, 0], [0.082, 1.44, 0], [0.085, 1.402, 0], [0.076, 1.372, 0]].map(([x, y, z]) => new THREE.Vector3(z, y, x))), bend = new THREE.TubeGeometry(hooked, 14, 0.0085, 7), p = bend.attributes.position, c = new THREE.Vector3();
  // (drawn out to a point)
  for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 8) / 14; hooked.getPointAt(u, c); const k = u > 0.6 ? 1 - 0.92 * ((u - 0.6) / 0.4) : 1; p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k); } bend.computeVertexNormals();
  const mesh = made([
    part(new THREE.CylinderGeometry(0.016, 0.0185, 2.34, 10, 12), pole, [0, 0.29, 0]), part(new THREE.CylinderGeometry(0.0022, 0.0145, 0.2, 4), tip, [0, 1.6, 0], [0, Math.PI / 4, 0]), part(bend, metal),
    part(ring([[0.0165, 1.26], [0.0215, 1.262], [0.0215, 1.29], [0.0195, 1.3], [0.0185, 1.42], [0.022, 1.44], [0.021, 1.48], [0.0135, 1.505], [0.001, 1.51]], 12), metal), part(ring([[0.001, -0.9], [0.013, -0.898], [0.0215, -0.875], [0.0215, -0.79], [0.018, -0.785]], 10), metal),
  ], METAL);
  mesh.scale.setScalar(s); mesh.name = 'pike'; return mesh;
}
