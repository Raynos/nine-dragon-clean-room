// The district bosses as bodies, and what each has with him as things of their own, for the fight to move and to hide.
// Luk, head of the stair porters, 52: big, heavy in the shoulders, a singlet, trousers rolled over rubber shoes, a callus like a
// fist where the pole lies. Tsang, 38, forty-one fights: lean, bare to the waist, shorts, gloves, wrapped wrists.
import * as THREE from 'three/webgpu';
import { band, overShoulder, singlet, trunkRing } from '../../hero/chest';
import { beltY, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { Geo, MAT, type Ring } from '../../hero/geo';
import type { GangRole } from '../../hero/gang';
import { pad } from '../../hero/guard';
import type { CreateOptions, Hero } from '../../hero/hero';
import { BODY_TINT } from '../../hero/body';

export type Boss = GangRole & Pick<CreateOptions, 'fittings'>;
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const GREY = hex(0x5d5a57), INK: RGB = [0.014, 0.012, 0.012], RUBBER = hex(0x20211f), INDIGO = hex(0x33435c), COTTON = hex(0xb9ad95), RUST = hex(0x7d3420), CLOTH = hex(0xd9d2c2), STRIPE = hex(0x2d5c86);
const RED = hex(0xa81f1c), CREAM = hex(0xe2d9c4), GLOVE = hex(0x8d1a16), GOLD = hex(0xb98a35), BLACK = hex(0x1a1a1c);
const bare: Outfit = {
  coat: { col: COTTON, trim: COTTON, hem: 0.9, flare: 0, sleeve: 0.2, sash: null, belt: null }, stripped: true, trousers: INDIGO, boots: { col: RUBBER, top: 1.8, sole: 0.02, soleCol: hex(0x6d6a5e) },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: GREY, style: 'short' }, held: null,
};

/** where the pole has lain for thirty years: a cushion of hard skin on top of each shoulder, the left one like a fist */
const CALLUS = { L: 1, R: 0.55 } as const, CARRY = 0.125;
function callus(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, tone = B.skinTone.map((v, i) => v * BODY_TINT * [1.12, 0.93, 0.84][i]) as RGB;
  for (const [side, k] of Object.entries(CALLUS)) {
    const x0 = (side === 'L' ? 1 : -1) * CARRY, line = overShoulder(B, x0, 0.3, 0.3, -0.004, 6), mid = (line.length - 1) / 2;
    // (laid along the line over the shoulder: `y` goes from front to back)
    const at = (y: number): THREE.Vector3 => { const u = Math.min(line.length - 1.001, Math.max(0, mid + y / (0.022 * s))), i = Math.floor(u); return line[i].clone().lerp(line[i + 1], u - i); };
    pad(g, (x, y, lift, o) => { const p = at(y); return o.set(p.x + x, p.y + lift - 6 * x * x / s, p.z); }, { w: 0.036 * s * (0.7 + 0.3 * k), h: 0.046 * s * (0.7 + 0.3 * k), n: 2.3, thick: 0.007 * s * k, crown: 0.015 * s * k, mat: MAT.skin, col: tone, skin: (p, o) => { B.torsoSkin(p, o); }, seg: 14 });
  }
}

export const LUK: Boss = {
  seed: 1201, params: { sex: 0, age: 52, neck: 0.012, height: 1.84, build: 0.72, muscle: 0.92, skin: 0.56, legRatio: -0.25, headScale: 0.98, face: { jawWidth: 0.85, chin: 0.1, cheek: 0.1, brow: 0.65, browTilt: 0.1, noseWidth: 0.6, noseLen: 0.2, eyeSize: -0.25, lips: 0.1, fat: 0.25 } },
  outfit: { ...bare, coat: { ...bare.coat, sash: RUST }, legs: { end: 1.36, wide: 0.012, roll: true } },
  fittings: (W) => { singlet(W, COTTON); callus(W); },
};

/** the end of his forearms: tape to a hand above the wrist, and over it the glove, laced, with its own thumb */
function gloves(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, { restPos, id } = B.rig;
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(), sx = sd === 'L' ? 1 : -1;
    g.tube([1.62, 1.64, 1.7, 1.76, 1.82, 1.88, 1.9].map((t, i) => B.limbRing('arm', sd, t, (i ? 0.005 : -0.002) * s)), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', sd, r.s!, o), disp: (r, _i, a) => 0.0016 * s * Math.sin(r.s! * 110 + a), col: (r, _i, a, o) => { const k = 0.88 + 0.12 * Math.sin(r.s! * 110 + a); for (let i = 0; i < 3; i++) o[i] = CREAM[i] * k; } });
    g.smooth(m);
    // the glove goes on from the wrist: cuff, throat, the padded fist, rounded off
    const wrist = B.limbRing('arm', sd, 2), dir = restPos[id[`hand${sd}`]].clone().sub(restPos[id[`fore${sd}`]]).normalize(), m2 = g.mark(), hand = id[`hand${sd}`];
    const shape: [number, number, number, number][] = [[-0.052, 0.038, 0.036, 0], [-0.054, 0.045, 0.042, 0], [-0.02, 0.043, 0.04, 0], [0.006, 0.045, 0.042, 0.002], [0.04, 0.058, 0.054, 0.006], [0.082, 0.066, 0.064, 0.012], [0.122, 0.064, 0.062, 0.016], [0.15, 0.05, 0.05, 0.016], [0.166, 0.026, 0.028, 0.014], [0.17, 0.004, 0.004, 0.012]];
    const q = wrist.q, palm = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const ring = ([d, rx, rz, off]: readonly number[]): Ring => ({ c: wrist.c.clone().addScaledVector(dir, d * s).addScaledVector(palm, off * s), q, rx: rx * s, rz: rz * s, n: 2.3, v: d, s: d });
    g.tube(shape.map(ring), 16, { mat: MAT.leather, cap1: true, skin: (r, _i, _a, _p, o) => { o.add(hand, r.s! < -0.03 ? 0.6 : 1); if (r.s! < -0.03) o.add(id[`twist${sd}`], 0.4); }, col: (r, _i, a, o) => { const cuff = r.s! < 0.0, k = cuff ? 1 : 0.9 + 0.35 * Math.max(0, r.s! * 6 - 0.55) - 0.2 * Math.max(0, Math.cos(a * 2)) * (r.s! > 0.05 ? 0.4 : 0), c = cuff ? CREAM : GLOVE; for (let i = 0; i < 3; i++) o[i] = c[i] * k; } });
    g.smooth(m2);
    const m3 = g.mark(), side = new THREE.Vector3(1, 0, 0).applyQuaternion(q), thumb = side.multiplyScalar(-sx * Math.sign(side.x || 1) * 1);
    g.tube([[0.012, 0.012, 0.03], [0.03, 0.022, 0.044], [0.062, 0.025, 0.056], [0.092, 0.021, 0.056], [0.108, 0.006, 0.052]].map(([d, r, out]) => ({ ...ring([d, r, r, 0.018]), c: wrist.c.clone().addScaledVector(dir, d * s).addScaledVector(thumb, out * s).addScaledVector(palm, 0.024 * s) })), 9, { mat: MAT.leather, cap0: true, cap1: true, skin: (_r, _i, _a, _p, o) => { o.one(hand); }, col: (_r, _i, _a, o) => { for (let i = 0; i < 3; i++) o[i] = GLOVE[i] * 0.92; } });
    g.smooth(m3);
  }
}
/** a boxer's waistband, a hand high, with a gold line along both its edges */
function waistband(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), m = g.mark();
  g.tube([[-0.05, 0.004], [-0.052, 0.013], [-0.03, 0.016], [0, 0.015], [0.03, 0.014], [0.05, 0.011], [0.052, 0.002]].map(([d, e]) => ({ ...trunkRing(B, yb + d * s, e * s), s: d })), 30, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), disp: (r, _i, a) => (Math.abs(r.s!) < 0.045 ? 0.0012 * s * Math.sin(a * 46) : 0), col: (r, _i, _a, o) => { const c = Math.abs(r.s!) > 0.04 ? GOLD : BLACK; for (let i = 0; i < 3; i++) o[i] = c[i]; } });
  g.smooth(m);
}

export const TSANG: Boss = {
  seed: 1202, params: { sex: 0, age: 38, neck: 0.012, height: 1.76, build: -0.35, muscle: 0.95, skin: 0.42, legRatio: 0.2, face: { jawWidth: 0.35, chin: 0.4, cheek: 0.55, brow: 0.5, browTilt: 0.35, noseWidth: 0.7, noseBridge: -0.4, eyeSize: -0.1, fat: -0.5 } },
  outfit: { ...bare, trousers: RED, legs: { end: 0.72, wide: 0.034 }, boots: { col: BLACK, top: 1.62, sole: 0.012, soleCol: CREAM }, hair: { col: INK, style: 'short' }, held: 'fists', mitts: true },
  fittings: (W) => { waistband(W); gloves(W); },
};

// ---------------------------------------------------------------- Luk's things
export const POLE = { long: 2.4, thick: 0.045, rope: 0.55, can: [0.26, 0.36, 0.26] } as const;
const std = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness });
const named = <T extends THREE.Object3D>(o: T, name: string): T => { o.name = name; o.traverse((m) => { m.castShadow = m.receiveShadow = true; }); return o; };
const coloured = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.95 });

/** bamboo: rings where its joints are, rubbed dark in the middle, the ends bound with wire. Along x */
function pole(): THREE.Mesh {
  const r = POLE.thick / 2, pts: THREE.Vector2[] = [], col: number[] = [], joints = [-0.98, -0.7, -0.4, -0.08, 0.25, 0.56, 0.86], h = POLE.long / 2, xs = [-h];
  for (const j of joints) xs.push(j - 0.012, j - 0.004, j, j + 0.004, j + 0.014); xs.push(h);
  for (const x of xs) { const d = Math.min(...joints.map((j) => Math.abs(j - x))); pts.push(new THREE.Vector2(r * (0.9 + (d < 0.002 ? 0.16 : d < 0.006 ? 0.1 : 0)) * (1 - 0.1 * Math.abs(x) / h), x)); }
  const g = new THREE.LatheGeometry([new THREE.Vector2(0.001, -h), ...pts, new THREE.Vector2(0.001, h)], 12), p = g.attributes.position, warm = new THREE.Color(0xb08a4a), dark = new THREE.Color(0x6e4a24), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getY(i), d = Math.min(...joints.map((j) => Math.abs(j - x))); c.copy(warm).lerp(dark, Math.min(1, 0.75 * Math.exp(-((x / 0.22) ** 2)) + (d < 0.005 ? 0.5 : 0) + 0.12 * Math.sin(i * 1.7) ** 2)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.rotateZ(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.5 })), wire = std(0x8f8a7c, 0.45, 0.7);
  for (const x of [-h + 0.05, h - 0.05]) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.036, 12), wire); ring.rotation.z = Math.PI / 2; ring.position.x = x; mesh.add(ring); }
  return named(mesh, 'pole');
}
/** a square twenty litre can, its origin where the rope is tied, over the middle of its bail */
function can(name: string): THREE.Group {
  const [w, h, d] = POLE.can, o = new THREE.Group(), tin = std(0x4f7d86, 0.42, 0.35), bright = std(0xa9b0ae, 0.35, 0.8), rust = std(0x7a4a2c, 0.8, 0.2), up = 0.11;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh => { const k = new THREE.Mesh(g, m); k.position.set(x, y - up, z); o.add(k); return k; };
  const side = new THREE.Shape(), r = 0.022, a = w / 2, b = d / 2;
  side.moveTo(-a + r, -b); side.lineTo(a - r, -b); side.quadraticCurveTo(a, -b, a, -b + r); side.lineTo(a, b - r); side.quadraticCurveTo(a, b, a - r, b); side.lineTo(-a + r, b); side.quadraticCurveTo(-a, b, -a, b - r); side.lineTo(-a, -b + r); side.quadraticCurveTo(-a, -b, -a + r, -b);
  const box = (tall: number, grow: number): THREE.BufferGeometry => { const g = new THREE.ExtrudeGeometry(side, { depth: tall, bevelEnabled: false, curveSegments: 3 }); g.rotateX(-Math.PI / 2); g.scale(1 + grow, 1, 1 + grow); return g; };
  add(box(h - 0.012, 0), tin, 0, -h + 0.006, 0); add(box(0.014, 0.05), rust, 0, -h, 0); add(box(0.014, 0.05), bright, 0, -0.014, 0);
  // two beads pressed into its sides, its screw cap, and the bail the rope goes to
  for (const y of [-h * 0.34, -h * 0.68]) add(box(0.012, 0.035), tin, 0, y, 0);
  add(new THREE.CylinderGeometry(0.032, 0.034, 0.022, 14), bright, a * 0.52, 0.011, b * 0.48);
  const bail = add(new THREE.TorusGeometry(0.1, 0.006, 6, 18, Math.PI), bright, 0, 0.002, 0); bail.scale.y = 1.05;
  return named(o, name) as THREE.Group;
}
/** hemp, hanging down from its origin */
function rope(name: string): THREE.Mesh {
  const g = new THREE.CylinderGeometry(0.0095, 0.0095, POLE.rope, 7, 22), p = g.attributes.position, c: number[] = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), t = 0.5 + 0.5 * Math.sin(3 * a + y * 190), k = 1 + 0.22 * t; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); const v = 0.45 + 0.55 * t; c.push(0.42 * v, 0.28 * v, 0.13 * v); }
  g.translate(0, -POLE.rope / 2, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  return named(new THREE.Mesh(g, coloured), name);
}
/** his towel, folded lengthways, over one shoulder: it goes where the collar bone goes */
function towel(body: Hero, side: 'L' | 'R'): THREE.Mesh {
  const B = body.body, g = new Geo(), { id, restPos, restQ } = body.rig, bone = id[`clav${side}`], back = restQ[bone].clone().invert();
  band(g, B, overShoulder(B, (side === 'L' ? 1 : -1) * CARRY, 0.17, 0.1, 0.02, 14), 0.052, 0.011, 10, (_p, o) => { o.one(bone); }, (v) => ((v > 0.03 && v < 0.055) || (v > 0.07 && v < 0.08) || (v > 0.945 && v < 0.97) ? STRIPE : CLOTH));
  const geo = g.toGeometry(), c = geo.attributes.color; geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: c.count }, (_, i) => [c.getX(i), c.getY(i), c.getZ(i)]).flat(), 3));
  for (const n of ['skinIndex', 'skinWeight', 'mat', 'uv1']) geo.deleteAttribute(n);
  geo.translate(-restPos[bone].x, -restPos[bone].y, -restPos[bone].z); geo.applyQuaternion(back);
  const mesh = named(new THREE.Mesh(geo, coloured), side === 'L' ? 'towel-left' : 'towel-right'); mesh.frustumCulled = false; body.bones[bone].add(mesh);
  return mesh;
}

export interface LukThings { pole: THREE.Mesh; canLeft: THREE.Group; canRight: THREE.Group; ropeLeft: THREE.Mesh; ropeRight: THREE.Mesh; towelLeft: THREE.Mesh; towelRight: THREE.Mesh }
/** What Luk has with him. The pole (2.4 m along x, its middle at the origin), the cans (origin where the rope is tied) and the ropes (0.55 m down from their origin: `scale.y` stretches them) hang on nothing: whoever plays the fight adds and moves them. The towels lie on his shoulders, the right one put away */
export function lukThings(body: Hero): LukThings {
  const towelLeft = towel(body, 'L'), towelRight = towel(body, 'R'); towelRight.visible = false;
  return { pole: pole(), canLeft: can('can-left'), canRight: can('can-right'), ropeLeft: rope('rope-left'), ropeRight: rope('rope-right'), towelLeft, towelRight };
}
