// Old Sze, who makes the rope (mission 15): seventy, small, a canvas jacket, a harness older than he is, hands much too big for her. The jacket's
// sleeves are dark with tar from the elbow down and turned up there, so that the pale line shows before them from across the path; the coil hangs at her left hip and
// the knife is behind it. The lead, the knife and its sheath are things of their own.
import * as THREE from 'three/webgpu';
import { band, overShoulder } from '../../hero/chest';
import { beltY, coatRing, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp, ss } from '../../hero/rng';
import type { Boss } from './bodies';
import { hangs } from './sung-body';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const CANVAS = hex(0x8b7b5d), SEAM = hex(0x6f6144), TAR = hex(0x3b2f25), LEGS = hex(0x43474a), WEB = hex(0x5a3a22), WORN = hex(0x93693f), STEEL = hex(0x8d9294), HEMP = hex(0xc4ad7a), SHOE = hex(0x2a2521), WRAP = hex(0x6b6352), HAIR = hex(0x9c9992);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), PI = Math.PI;

/** broad webbing: over both shoulders, round the chest and the hips, a loop round each thigh; a steel ring before the breastbone and one between the blades */
function harness(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), M = B.rig.m, trunk = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, at = laid(W), high = M.shY - 0.135 * s;
  const web = (_v: number, a: number): RGB => (Math.abs(Math.sin(a)) > 0.93 ? WORN : WEB);
  for (const x of [-0.1, 0.1]) band(g, B, overShoulder(B, x, -0.02, -0.02, 0.031, 6).map((p) => { /* (the jacket lies closer on her shoulders than on her chest: down to it) */ return V(p.x, p.y - 0.012 * s * ss(M.shY - 0.17 * s, M.shY + 0.03 * s, p.y), p.z); }), 0.019, 0.0042, 8, trunk, web);
  const round = (y: number, h: number, off: number): void => { const m = g.mark(); g.tube([[-h, off - 0.004], [-h, off + 0.004], [h, off + 0.004], [h, off - 0.004]].map(([d, e]) => ({ ...coatRing(B, y + d * s, e * s), s: d })), 28, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => { trunk(p, o); }, col: (r, _i, a, o) => { const k = 0.9 + 0.14 * Math.sin(a * 7 + r.s! * 90); for (let j = 0; j < 3; j++) o[j] = WEB[j] * k; } }); g.smooth(m); };
  round(high, 0.017, 0.009); round(yb - 0.01 * s, 0.026, 0.012);
  // where they cross there is a plate of leather with the ring sewn in: the line of the path is clipped to that one
  for (const back of [false, true]) {
    pad(g, at.chest(0, high, 0.012 * s, back, 0.7), { w: 0.038 * s, h: 0.032 * s, n: 3, thick: 0.006 * s, mat: MAT.leather, col: WEB, edge: WORN, skin: trunk, seg: 12 });
    const on = at.chest(0, high - 0.02 * s, 0.024 * s, back, 0.9); cord(g, Array.from({ length: 13 }, (_, i) => on(0.024 * s * Math.sin((i / 12) * PI * 2), 0.024 * s * Math.cos((i / 12) * PI * 2), 0, V())), 0.0042 * s, MAT.metal, STEEL, trunk, 6);
  }
  pad(g, at.waist(0, yb - 0.01 * s, 0.016 * s), { w: 0.03 * s, h: 0.026 * s, n: 6, thick: 0.006 * s, mat: MAT.metal, col: STEEL, skin: trunk, seg: 12 });
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(); g.tube([[0.25, 0.008], [0.25, 0.0195], [0.31, 0.0195], [0.31, 0.008]].map(([t, e]) => ({ ...B.limbRing('leg', sd, t, e * s), s: t })), 16, { mat: MAT.leather, skin: (r, _i, _a, _p, o) => { B.limbSkin('leg', sd, r.s!, o); }, col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = WEB[j]; } }); g.smooth(m);
    // strips of old canvas wound round her shins
    const n = g.mark(); g.tube([1.3, 1.31, 1.42, 1.53, 1.62, 1.71, 1.8, 1.9, 1.91].map((t, i, all) => ({ ...B.limbRing('leg', sd, t, (i === 0 || i === all.length - 1 ? 0.003 : 0.0105 + 0.0025 * (i % 2)) * s), s: t })), 12, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('leg', sd, r.s!, o); }, col: (r, i, a, o) => { const k = 0.86 + 0.16 * Math.sin(r.s! * 70 + a) - 0.1 * (i % 2); for (let j = 0; j < 3; j++) o[j] = WRAP[j] * k; } }); g.smooth(n);
  }
}

/** fifty years of tarred rope have gone over her forearms: the canvas is dark from the elbow down, and in patches above it */
function tarred(W: Wardrobe): void {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, p = V();
  for (const [sd, sx] of [['L', 1], ['R', -1]] as const) {
    const a = B.limbRing('arm', sd, 0).c, way = B.limbRing('arm', sd, 1).c.clone().sub(a), l = way.lengthSq();
    for (let v = W.coat!.base + (W.coat!.nu + 1) * W.coat!.rows; v < g.verts; v++) {
      p.fromArray(g.pos, v * 3); if (g.mat[v] !== MAT.cloth || p.x * sx < M.sw - 0.02 * s || p.y > M.shY + 0.1 * s || p.y < M.hipY - 0.1 * s) continue;
      const t = p.sub(a).dot(way) / l, x = g.pos[v * 3 + 2] / s, k = ss(0.42, 0.86, t + 0.12 * Math.sin(x * 60 + t * 9) + 0.06 * Math.sin(x * 140)); if (t > 1.24) continue;
      for (let j = 0; j < 3; j++) g.col[v * 4 + j] = lerp(g.col[v * 4 + j], TAR[j] * (0.9 + 0.2 * Math.sin(t * 31 + x * 50)), k);
    }
  }
}

export const SZE_BODY: Boss = {
  seed: 1215, params: { sex: 1, age: 70, neck: 0.012, height: 1.5, build: -0.05, muscle: 0.6, skin: 0.52, legRatio: -0.05, hands: 1.36 },
  outfit: {
    coat: { col: CANVAS, trim: SEAM, cuffs: TAR, hem: 0.86, flare: 0.01, sleeve: 1.3, sash: null, belt: null }, trousers: LEGS, legs: { end: 1.36, wide: 0.008 }, boots: { col: SHOE, top: 1.8, sole: 0.016, soleCol: HEMP },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'bun', grey: 0.9 }, coil: HEMP, held: null,
  },
  fittings: (W) => { tarred(W); harness(W); },
};

export interface SzeThings { /** a lump of lead on its eye: the line is made fast at its origin, it hangs down -y. In her right hand until somebody takes it */ lead: THREE.Group; /** right hand, its edge along +y; not seen until she draws it */ knife: THREE.Group; /** the same knife in its sheath, behind the coil */ sheathed: THREE.Group; /** she has it in her hand, or behind the coil */ draws(out: boolean): void }
/** Once, after `create` */
export function szeThings(body: Hero): SzeThings {
  const s = body.body.s, B = body.body, grey = new THREE.MeshStandardNodeMaterial({ color: 0x6f7478, roughness: 0.55, metalness: 0.55 }), steel = new THREE.MeshStandardNodeMaterial({ color: 0xc2c8c8, roughness: 0.28, metalness: 0.8 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x6b4526, roughness: 0.7 }), hemp = new THREE.MeshStandardNodeMaterial({ color: 0xd8c596, roughness: 0.9 }), red = new THREE.MeshStandardNodeMaterial({ color: 0xa8301f, roughness: 0.9 }), hide = new THREE.MeshStandardNodeMaterial({ color: 0x3f2a1a, roughness: 0.75 });
  const add = (on: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material): void => { on.add(new THREE.Mesh(g, m)); };
  // cast in a mould, six flat sides, thicker below; a red rag at the eye, so that whoever hauls it up in the fog sees where it ends
  const lead = new THREE.Group(); lead.name = 'lead'; add(lead, new THREE.TorusGeometry(0.014, 0.0045, 6, 14).translate(0, -0.012, 0), grey); add(lead, new THREE.CylinderGeometry(0.018, 0.041, 0.115, 6).translate(0, -0.082, 0), grey); add(lead, new THREE.CylinderGeometry(0.041, 0.031, 0.02, 6).translate(0, -0.149, 0), grey);
  add(lead, new THREE.TorusGeometry(0.02, 0.0075, 6, 12).rotateX(PI / 2).translate(0, -0.03, 0), red); add(lead, new THREE.ConeGeometry(0.013, 0.05, 5).rotateZ(2.5).translate(0.03, -0.046, 0), red);
  // a rope maker's knife: a straight back, a broad blade that does not taper, a wooden grip bound with twine
  const shape = new THREE.Shape(); shape.moveTo(-0.007, 0.06); shape.lineTo(-0.007, 0.2); shape.lineTo(0.004, 0.205); shape.quadraticCurveTo(0.02, 0.19, 0.021, 0.16); shape.lineTo(0.018, 0.06); shape.closePath();
  const grip = (on: THREE.Object3D): void => { add(on, new THREE.CylinderGeometry(0.0115, 0.013, 0.12, 8).scale(1, 1, 1.35), wood); for (const y of [-0.03, 0.03]) add(on, new THREE.CylinderGeometry(0.0128, 0.0128, 0.022, 8).scale(1, 1, 1.35).translate(0, y, 0), hemp); };
  const knife = new THREE.Group(); knife.name = 'knife'; grip(knife); add(knife, new THREE.ExtrudeGeometry(shape, { depth: 0.0022, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -0.0011).rotateY(-PI / 2), steel);
  const sheathed = new THREE.Group(), hilt = new THREE.Group(); grip(hilt); sheathed.name = 'sheathed'; hilt.position.y = 0.06; sheathed.add(hilt); add(sheathed, new THREE.CylinderGeometry(0.021, 0.013, 0.17, 6).scale(0.5, 1, 1).translate(0, -0.085, 0), hide);
  for (const o of [lead, knife, sheathed]) { o.scale.setScalar(s * 1.12); o.traverse((q) => { q.castShadow = q.receiveShadow = true; }); }
  body.sockets.gripR.add(lead, knife); knife.visible = false;
  // (behind the coil, a little to her back, its grip leaning forward to the hand)
  const ring = coatRing(B, beltY(B) - 0.01 * s), a = 2.15; sheathed.position.set(Math.sin(a) * (ring.rx + 0.034 * s), beltY(B) + 0.015 * s, ring.c.z + Math.cos(a) * ((ring.rzb ?? ring.rz) + 0.034 * s)); sheathed.rotation.set(0.35, a, 0, 'YXZ'); hangs(body, body.rig.id.hips, sheathed);
  return { lead, knife, sheathed, draws(out) { knife.visible = out; hilt.visible = !out; lead.visible = !out; } };
}
