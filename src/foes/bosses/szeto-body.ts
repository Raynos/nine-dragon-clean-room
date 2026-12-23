// Szeto, who heats the rivets for the steel gang of Sparrow Town (story-v2/bosses-and-zone.md): thirty-four, eleven years on a beam. What a rivet heater
// wears: a hard canvas jerkin over a rust red shirt with short sleeves, leather gauntlets up to the elbow, burnt at the fingers, a rag round her hair, goggles pulled
// down round her neck, a broad belt with a bag of cold rivets and the line she is clipped on with. In her right hand the long tongs, in them a rivet that glows.
import * as THREE from 'three/webgpu';
import { armholes } from '../../hero/chest';
import { beltY, coatRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp, ss } from '../../hero/rng';
import type { Boss } from './bodies';
import { rag, type Fit } from './kerchief';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const CANVAS = hex(0x5b5a4b), EDGE = hex(0x403f35), RUST = hex(0x9a4a2c), LEGS = hex(0x3b4350), HIDE = hex(0x7b5230), BURNT = hex(0x2b2019), WEB = hex(0x7f6a3d), STEEL = hex(0x8f9698), GLASS = hex(0x1b2a26), BOOT = hex(0x4a3524), RAG = hex(0x2f5a63), HAIR = hex(0x171514);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), PI = Math.PI;

/** gauntlets: split hide, stiff, a wide mouth below the elbow; black towards the hand */
function gauntlets(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s;
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(); g.tube([[1.2, 0.009], [1.195, 0.019], [1.23, 0.0205], [1.4, 0.0135], [1.6, 0.0125], [1.8, 0.0105], [1.93, 0.0095], [2.02, 0.0085], [2.05, 0.002]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 16, {
      mat: MAT.leather, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i > 1 && i < 6 ? 0.0018 * s * Math.sin(a * 2 + r.s! * 26) : 0),
      col: (r, i, a, o) => { const k = ss(1.45, 1.95, r.s! + 0.05 * Math.sin(a * 3)), seam = i === 1 || i === 2 ? 0.75 : 1; for (let j = 0; j < 3; j++) o[j] = lerp(HIDE[j], BURNT[j], k) * (i ? seam : 0.35); },
    }); g.smooth(m);
  }
}
/** the broad belt, the bag at her right hip, the line with its hook at the left, the goggles below her throat */
function rigged(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, { chest, waist } = laid(W), m = g.mark();
  g.tube([[-0.032, 0.008], [-0.031, 0.018], [0.031, 0.018], [0.032, 0.008]].map(([d, e]) => ({ ...coatRing(B, yb + d * s, e * s), s: d })), 26, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => { skin(p, o); }, col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = WEB[j]; } }); g.smooth(m);
  pad(g, waist(0, yb, 0.02 * s), { w: 0.033 * s, h: 0.027 * s, n: 6, thick: 0.005 * s, mat: MAT.metal, col: STEEL, skin, seg: 12 });
  const bag = waist(-1.15, yb - 0.075 * s, 0.022 * s); pad(g, bag, { w: 0.062 * s, h: 0.072 * s, n: 5, thick: 0.036 * s, crown: 0.012 * s, mat: MAT.leather, col: HIDE, edge: dim(HIDE, 0.6), skin, seg: 14 }); pad(g, waist(-1.15, yb - 0.02 * s, 0.05 * s), { w: 0.064 * s, h: 0.02 * s, n: 6, thick: 0.012 * s, mat: MAT.leather, col: dim(HIDE, 0.7), skin, seg: 10 });
  const on = waist(1.1, yb, 0.026 * s), at = (x: number, y: number, z = 0): THREE.Vector3 => on(x * s, y * s, z * s, V());
  cord(g, [[-0.07, -0.005], [-0.062, -0.09], [-0.03, -0.155], [0.015, -0.165], [0.045, -0.11], [0.052, -0.045]].map(([x, y]) => at(x, y)), 0.006 * s, MAT.cloth, WEB, skin, 6);
  cord(g, Array.from({ length: 11 }, (_, i) => at(0.052 + 0.014 * Math.sin((i / 10) * PI * 2), -0.018 + 0.03 * Math.cos((i / 10) * PI * 2), 0.004)), 0.0042 * s, MAT.metal, STEEL, skin, 5);
  // (their strap lies on her collar)
  const top = neckLine(W), front = chest(0, top - 0.062 * s, 0.013 * s, false, 0.35), f = (x: number, y: number, z = 0): THREE.Vector3 => front(x * s, y * s, z * s, V());
  for (const sx of [1, -1]) {
    cord(g, [f(0.055 * sx, 0.004), f(0.068 * sx, 0.035), f(0.074 * sx, 0.062)], 0.0055 * s, MAT.leather, BURNT, skin, 5);
    pad(g, (x, y, lift, o) => front(sx * 0.031 * s + x, y, lift, o), { w: 0.026 * s, h: 0.022 * s, n: 2, thick: 0.017 * s, mat: MAT.leather, col: BURNT, skin, seg: 14 }); pad(g, (x, y, lift, o) => front(sx * 0.031 * s + x, y, 0.0165 * s + lift, o), { w: 0.0185 * s, h: 0.0155 * s, n: 2, thick: 0.002 * s, mat: MAT.polish, col: GLASS, skin, seg: 12 });
  }
}
/** holes with brown rims where sparks have landed, on the front of the jerkin and on her thighs */
function sparks(W: Wardrobe): void {
  const { gear: g, B } = W, s = B.s; for (let v = 0; v < g.verts; v++) { if (g.mat[v] !== MAT.cloth) continue; const x = g.pos[v * 3] / s, y = g.pos[v * 3 + 1] / s, z = g.pos[v * 3 + 2] / s; if (z < 0.02) continue; const k = 0.55 * ss(0.93, 1, Math.sin(x * 91 + y * 37) * Math.sin(y * 73 - x * 29) + 0.08); if (k > 0) for (let j = 0; j < 3; j++) g.col[v * 4 + j] = lerp(g.col[v * 4 + j], BURNT[j], k); }
}

const dressed = (fit: Fit) => (W: Wardrobe): void => { armholes(W, CANVAS, RUST, EDGE); sparks(W); gauntlets(W); rigged(W); rag(W, fit, RAG, 0.012); };
export const SZETO_BODY: Boss = {
  seed: 1219, params: { sex: 1, age: 34, neck: 0.012, height: 1.68, build: 0.15, muscle: 0.95, shoulders: 1.17, skin: 0.52, legRatio: 0, hands: 1.05 },
  outfit: {
    coat: { col: CANVAS, trim: EDGE, sleeves: RUST, cuffs: dim(RUST, 0.8), hem: 0.86, flare: 0.012, sleeve: 0.74, wide: 1.06, sash: null, belt: null }, trousers: LEGS, boots: { col: BOOT, top: 1.6, sole: 0.026, soleCol: BURNT }, gloves: BURNT,
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', cut: 'crop' }, held: null,
  },
  fittings: dressed('built'),
};
/** the same for whoever puts her finished head on: the rag lies on its short hair */
export const SZETO_HEAD_BODY: Boss = { ...SZETO_BODY, fittings: dressed('head') };

export interface SzetoThings {
  /** right hand: the grips in the fist, the jaws 0.7 m away along +y */ tongs: THREE.Group;
  /** in the jaws, and orange hot. To throw one, hide it and draw your own: `rivet.getWorldPosition` says where it leaves */ rivet: THREE.Mesh;
  /** 0 cold and grey, 1 just out of the fire */ heat(k: number): void;
}
/** Once, after `create` */
export function szetoThings(body: Hero): SzetoThings {
  const s = body.body.s, iron = new THREE.MeshStandardNodeMaterial({ color: 0x4d5356, roughness: 0.5, metalness: 0.7 }), worn = new THREE.MeshStandardNodeMaterial({ color: 0x8d9496, roughness: 0.35, metalness: 0.8 }), hot = new THREE.MeshStandardNodeMaterial({ color: 0x5a4a44, roughness: 0.6, metalness: 0.4, emissive: 0xff4208 });
  const tongs = new THREE.Group(); tongs.name = 'tongs'; const add = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; tongs.add(o); return o; };
  // two bars that cross at a pin; the grips closed in her hand, the jaws round the shank of a rivet
  for (const sz of [1, -1]) {
    const line = new THREE.CatmullRomCurve3([[-0.08, 0.012], [0.06, 0.013], [0.3, 0.02], [0.5, 0.012], [0.545, 0], [0.59, -0.024], [0.65, -0.026], [0.7, -0.013]].map(([y, z]) => V(0.0035 * sz, y, z * sz)));
    add(new THREE.TubeGeometry(line, 18, 0.0068, 6), iron); add(new THREE.SphereGeometry(0.0095, 7, 5).translate(0.0035 * sz, -0.082, 0.012 * sz), worn);
  }
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.024, 9).rotateZ(PI / 2).translate(0, 0.545, 0), worn);
  const rivet = add(new THREE.CylinderGeometry(0.011, 0.011, 0.08, 9).rotateZ(PI / 2).translate(0.012, 0, 0), hot); rivet.name = 'rivet'; rivet.position.y = 0.692; const head = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 6, 0, PI * 2, 0, PI / 2).rotateZ(PI / 2).translate(-0.026, 0, 0), hot); rivet.add(head); rivet.scale.setScalar(0.8);
  tongs.scale.setScalar(s * 1.05); body.sockets.gripR.add(tongs); const heat = (k: number): void => { hot.emissiveIntensity = 1.7 * k; }; heat(1); return { tongs, rivet, heat };
}
