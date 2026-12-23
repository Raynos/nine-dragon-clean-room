// Tsui, who plans every fight of the Goodnight show (story-v2/bosses-and-zone.md): forty-nine, dressed to be thrown on a mat. A mustard sweatshirt with
// its sleeves pushed up, washed until it is soft, black training trousers, knee pads that have slid on boards for twenty years, light flat shoes, a roll of the blue
// tape she marks places with on her belt. A pencil behind her right ear, until she breaks it. In her hand the wooden sword people rehearse with.
import * as THREE from 'three/webgpu';
import { jumper } from '../../hero/chest';
import { beltY, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import type { Boss } from './bodies';
import type { Fit } from './kerchief';
import { hangs } from './sung-body';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const MUSTARD = hex(0xa9823c), RIB = hex(0x8a6a30), LEGS = hex(0x26282d), PADS = hex(0x15171a), SHELL = hex(0x3d4247), SCUFF = hex(0x8c8f90), BLUE = hex(0x2f7fb8), CORE = hex(0xc7b48c), WHITE = hex(0xd2cfc6), GUM = hex(0x8a6844), HAIR = hex(0x2b2725), WORN = hex(0xc0a066);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), PI = Math.PI;

/** a knee pad: an elastic sleeve round the leg and a shell in front, rubbed grey where she slides on it */
function pads(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s;
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(); g.tube([[0.79, 0.012], [0.795, 0.024], [0.84, 0.025], [1, 0.025], [1.14, 0.025], [1.185, 0.024], [1.19, 0.012]].map(([t, e]) => ({ ...B.limbRing('leg', sd, t, e * s), s: t })), 16, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('leg', sd, r.s!, o); }, col: (_r, i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = PADS[j] * (i === 1 || i === 5 ? 1.8 : 1); } }); g.smooth(m);
    const long = B.rig.m.thigh + B.rig.m.shin; pad(g, (x, y, lift, o) => { const r = B.limbRing('leg', sd, 1 - (y / long) * 2, 0.026 * s); return g.ringPoint(r, x / r.rx, lift, o); }, { w: 0.05 * s, h: 0.066 * s, n: 3.2, thick: 0.012 * s, crown: 0.01 * s, mat: MAT.leather, col: SHELL, edge: SCUFF, scuff: 0.5, skin: (p, o) => { const a = B.limbRing('leg', sd, 0.85).c, b = B.limbRing('leg', sd, 1.15).c, d = b.clone().sub(a); B.limbSkin('leg', sd, 0.85 + 0.3 * Math.min(1, Math.max(0, p.clone().sub(a).dot(d) / d.lengthSq())), o); }, seg: 16 });
  }
}
/** the sleeves are pushed up in folds; the tape hangs on a loop at her left hip */
function worked(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  for (const sd of ['L', 'R'] as const) { const m = g.mark(), seed = sd === 'L' ? 0 : 2; g.tube([[1.0, 0.012], [1.02, 0.022], [1.07, 0.027], [1.115, 0.0215], [1.15, 0.0275], [1.195, 0.022], [1.2, 0.019], [1.25, 0.0145], [1.24, 0.006]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i && i < 6 ? 0.0022 * s * Math.sin(a * 2 + r.s! * 40 + seed) : 0), col: (_r, i, _a, o) => { const c = i > 5 ? RIB : MUSTARD, k = i === 3 || i === 5 ? 0.75 : i === 8 ? 0.4 : 1; for (let j = 0; j < 3; j++) o[j] = c[j] * k; } }); g.smooth(m); }
  const on = laid(W).waist(1.25, yb - 0.115 * s, 0.03 * s), ring = (r: number, z: number): THREE.Vector3[] => Array.from({ length: 17 }, (_, i) => on(r * s * Math.sin((i / 16) * PI * 2), r * s * Math.cos((i / 16) * PI * 2), z * s, V()));
  for (const z of [0, 0.011]) { cord(g, ring(0.043, z), 0.0085 * s, MAT.polish, BLUE, skin, 6); cord(g, ring(0.031, z), 0.005 * s, MAT.cloth, CORE, skin, 5); }
  cord(g, [[0, -0.03, 0.02], [0.004, 0.02, 0.022], [0, 0.07, 0.012], [0, 0.11, 0.004]].map(([x, y, z]) => on(x * s, y * s, z * s, V())), 0.0045 * s, MAT.cloth, PADS, skin, 5);
}

export const TSUI_BODY: Boss = {
  seed: 1221, params: { sex: 1, age: 49, neck: 0.012, height: 1.66, build: -0.35, muscle: 0.55, shoulders: 0.88, skin: 0.42, legRatio: 0.03 },
  outfit: {
    coat: { col: MUSTARD, trim: RIB, hem: 0.88, flare: 0.006, sleeve: 1.16, wide: 1.2, worn: WORN, sash: null, belt: null }, trousers: LEGS, boots: { col: WHITE, top: 1.8, sole: 0.016, soleCol: GUM },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'long', cut: 'tail', grey: 0.2 }, held: null,
  },
  fittings: (W) => { jumper(W, MUSTARD, RIB, MAT.cloth); pads(W); worked(W); },
};

export interface TsuiThings { /** behind her right ear; hidden once she has broken it */ pencil: THREE.Group; /** right hand, along +y: ash wood, taped blue at the grip */ sword: THREE.Group; /** off its peg in the last part, when she does his moves back to him; not seen before */ hat: THREE.Group }
/** Once, after `create`. `fit`: 'head' when she wears her finished head, whose crown is lower: the hat sits lower on it */
export function tsuiThings(body: Hero, fit: Fit = 'built'): TsuiThings {
  const { rig } = body, { m, id } = rig, s = body.body.s, k = m.hk, node = (color: number, roughness: number): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness }), yellow = node(0xd9a321, 0.45), wood = node(0xb08a58, 0.6), lead = node(0x26262a, 0.5), pink = node(0xc7746a, 0.8), blue = node(0x2f7fb8, 0.5);
  const add = (on: THREE.Object3D, g: THREE.BufferGeometry, mat: THREE.Material): void => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; on.add(o); };
  const pencil = new THREE.Group(); pencil.name = 'pencil'; add(pencil, new THREE.CylinderGeometry(0.0036, 0.0036, 0.084, 6), yellow); add(pencil, new THREE.ConeGeometry(0.0036, 0.013, 6).translate(0, 0.0485, 0), wood); add(pencil, new THREE.ConeGeometry(0.0014, 0.005, 5).translate(0, 0.0535, 0), lead); add(pencil, new THREE.CylinderGeometry(0.0038, 0.0038, 0.011, 6).translate(0, -0.046, 0), pink);
  // (it lies on top of the ear, its point forward and a little down)
  pencil.scale.setScalar(k); pencil.position.set(-0.0815 * k, m.headY + 0.036 * k, -0.04 * k); /* (a stub, sharpened down: a long one stood out before the ear) */ pencil.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.1, -0.24, 1).normalize()); hangs(body, id.head, pencil);
  const sword = new THREE.Group(); sword.name = 'wooden sword'; add(sword, new THREE.CylinderGeometry(0.0085, 0.0125, 0.74, 8).scale(0.72, 1, 1.35).translate(0, 0.45, 0), wood); add(sword, new THREE.SphereGeometry(0.0085, 8, 5).scale(0.72, 1, 1.35).translate(0, 0.82, 0), wood); add(sword, new THREE.CylinderGeometry(0.013, 0.014, 0.21, 8).scale(0.85, 1, 1.25).translate(0, -0.015, 0), blue); add(sword, new THREE.CylinderGeometry(0.026, 0.026, 0.01, 12).scale(0.7, 1, 1.2).translate(0, 0.092, 0), lead);
  sword.scale.setScalar(s); body.sockets.gripR.add(sword);
  // a player's hat from the prop store: a flat cone of straw, wide as her shoulders, a black band
  const straw = node(0xc2a05c, 0.85), hat = new THREE.Group(); straw.side = THREE.DoubleSide; hat.name = 'straw hat'; add(hat, new THREE.LatheGeometry([[0, 0.132], [0.02, 0.127], [0.075, 0.088], [0.1, 0.066], [0.17, 0.028], [0.245, -0.012], [0.248, -0.017], [0.24, -0.016]].map(([x, y]) => new THREE.Vector2(x, y)), 28), straw); add(hat, new THREE.CylinderGeometry(0.086, 0.107, 0.022, 24, 1, true).translate(0, 0.075, 0), lead);
  hat.scale.setScalar(k); hat.position.set(0, m.headY + (fit === 'head' ? 0.098 : 0.128) * k, -0.006 * k); hat.rotation.x = 0.08; hangs(body, id.head, hat); hat.visible = false; return { pencil, sword, hat };
}
