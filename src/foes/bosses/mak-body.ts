// Mak, who hung every door in the New Tower (story-v2/bosses-and-zone.md; the rules of his fight are in mak.ts): forty-seven, a door fitter. A bottle green
// work shirt, sleeves rolled over the elbow, a short leather apron with a pocket for the rule and the pencil, knees patched from kneeling at sills, sawdust on all
// of it; round his neck a string of wooden wedges, pale, so that one sees him turn in a dark room. A round mallet in his right hand, a long chisel in his left.
import * as THREE from 'three/webgpu';
import { beltY, coatRing, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp, ss } from '../../hero/rng';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const GREEN = hex(0x47604b), PALER = hex(0x64796a), LEGS = hex(0x4c4639), PATCH = hex(0x6d6450), HIDE = hex(0x74502f), DARK = hex(0x3c2817), DUST = hex(0xc9ac7c), WEDGE = hex(0xd0ab72), STRING = hex(0x8d7f62), BRASS = hex(0xa9823c), RED = hex(0xa03a28), BOOT = hex(0x3b2a1d), HAIR = hex(0x211d1a);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** the apron is the front of the skirt, in leather; its belt, the pocket with a rule and a pencil in it */
function aproned(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B) - 0.012 * s, skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, { waist } = laid(W), P = W.cloth.pos;
  for (let v = 0; v < P.length / 3; v++) { const a = Math.abs(Math.atan2(P[v * 3], P[v * 3 + 2])), up = P[v * 3 + 1] / s - W.out.coat.hem; if (a > 1.2) continue; const c = a > 1.08 || up < 0.018 ? DARK : HIDE, k = 0.94 + 0.08 * Math.sin(P[v * 3] * 60 / s + up * 40); W.cloth.mat[v] = MAT.leather; for (let j = 0; j < 3; j++) W.cloth.col[v * 4 + j] = c[j] * k; }
  const m = g.mark(); g.tube([[-0.021, 0.006], [-0.02, 0.018], [0.02, 0.018], [0.021, 0.006]].map(([d, e]) => ({ ...coatRing(B, yb + d * s, e * s), s: d })), 24, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => { skin(p, o); }, col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = DARK[j]; } }); g.smooth(m);
  pad(g, waist(0, yb, 0.019 * s), { w: 0.023 * s, h: 0.024 * s, n: 5, thick: 0.004 * s, mat: MAT.metal, col: BRASS, skin, seg: 10 });
  // (behind the hip the pouch does not lie in the way of his arm)
  pad(g, waist(-0.95, yb - 0.055 * s, 0.02 * s), { w: 0.05 * s, h: 0.058 * s, n: 5, thick: 0.02 * s, crown: 0.006 * s, mat: MAT.leather, col: HIDE, edge: DARK, skin, seg: 12 }); const on = waist(-0.95, yb, 0.034 * s), stick = (x: number, up: number, r: number, mat: number, col: RGB): void => { cord(g, [-0.02, up * 0.6, up].map((y) => on(x * s, y * s, 0, V())), r * s, mat, col, skin, 5); };
  stick(-0.02, 0.06, 0.006, MAT.polish, WEDGE); stick(0.004, 0.045, 0.0038, MAT.cloth, RED); stick(0.024, 0.05, 0.0055, MAT.metal, BRASS);
}
/** eleven wedges on a string, thick ends down, no two at the same slant */
function wedges(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, y0 = beltY(B) + 0.2 * s, front = laid(W).chest(0, y0, 0.012 * s, false, 0.15), top = M.neckY - 0.03 * s - y0;
  const line = (u: number, z = 0): THREE.Vector3 => { const x = 0.092 * s * Math.sin(u * 1.5) * (1 - 0.2 * ss(0.6, 1, Math.abs(u))); return front(x, lerp(0, top, Math.abs(u) ** 2.1), z * s, V()); };
  cord(g, Array.from({ length: 19 }, (_, i) => line(i / 9 - 1)), 0.0028 * s, MAT.cloth, STRING, skin, 5);
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) * 0.175, c = line(u, 0.004), a = u * 0.55 + 0.2 * Math.sin(i * 2.3), l = (0.037 + 0.004 * Math.sin(i * 1.7)) * s, dx = Math.sin(a), k = 0.86 + 0.16 * Math.sin(i * 2.9);
    pad(g, (x, y, lift, o) => { const px = c.x + x * Math.cos(a) + (y - l) * dx, py = c.y - x * Math.sin(a) + (y - l) * Math.cos(a), t = (l - y) / (2 * l); front(px, py - y0, 0, o); o.z += 0.004 * s + lift * (0.45 + 0.9 * t); return o; }, { w: 0.0145 * s, h: l, n: 9, thick: 0.013 * s, mat: MAT.polish, col: dim(WEDGE, k), edge: dim(WEDGE, k * 0.75), skin, seg: 8, cut: (x, y) => [x * (0.8 - 0.25 * (y / l)), y] });
  }
}
function worked(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, long = B.rig.m.thigh + B.rig.m.shin;
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(); g.tube([[0.8, 0.012], [0.805, 0.021], [0.86, 0.0235], [0.9, 0.0205], [0.905, 0.0235], [0.955, 0.023], [0.975, 0.018], [0.965, 0.006]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i && i < 7 ? 0.0015 * s * Math.sin(a * 3 + r.s! * 30) : 0), col: (_r, i, _a, o) => { const k = i === 3 ? 0.6 : i === 7 ? 0.35 : 1; for (let j = 0; j < 3; j++) o[j] = PALER[j] * k; } }); g.smooth(m);
    pad(g, (x, y, lift, o) => { const r = B.limbRing('leg', sd, 1 - (y / long) * 2, 0.0215 * s); return g.ringPoint(r, x / r.rx, lift, o); }, { w: 0.05 * s, h: 0.07 * s, n: 6, thick: 0.004 * s, mat: MAT.cloth, col: PATCH, edge: dim(PATCH, 0.7), skin: (p, o) => { const a = B.limbRing('leg', sd, 0.85).c, d = B.limbRing('leg', sd, 1.15).c.clone().sub(a); B.limbSkin('leg', sd, 0.85 + 0.3 * Math.min(1, Math.max(0, p.clone().sub(a).dot(d) / d.lengthSq())), o); }, seg: 14 });
  }
  // sawdust: on the shoulders, in the folds, on the knees
  for (let v = 0; v < g.verts; v++) { if (g.mat[v] !== MAT.cloth) continue; const x = g.pos[v * 3] / s, y = g.pos[v * 3 + 1] / s, k = (0.26 * ss(0.05, 0.9, g.nrm[v * 3 + 1]) + 0.1 * ss(0.75, 0.4, y)) * (0.6 + 0.4 * Math.sin(x * 83 + y * 61)); for (let j = 0; j < 3; j++) g.col[v * 4 + j] = lerp(g.col[v * 4 + j], DUST[j], Math.max(0, k)); }
}

export const MAK_BODY: Boss = {
  seed: 1226, params: { sex: 0, age: 47, neck: 0.011, height: 1.74, build: 0.05, muscle: 0.7, shoulders: 1.04, skin: 0.46, legRatio: 0, hands: 1.08 },
  outfit: {
    coat: { col: GREEN, trim: dim(GREEN, 0.7), hem: 0.68, flare: 0.012, sleeve: 0.95, wide: 1.1, worn: PALER, sash: null, belt: null }, trousers: LEGS, boots: { col: BOOT, top: 1.78, sole: 0.022 },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', cut: 'back', grey: 0.25 }, buttons: DARK, held: null,
  },
  fittings: (W) => { worked(W); aproned(W); wedges(W); },
};

export interface MakThings { /** right hand, its head up +y */ mallet: THREE.Group; /** left hand, the edge up +y */ chisel: THREE.Group; /** one of his wedges, 0.09 m, its thin end to +z, on the floor at y 0: put it at a sill. Not in the scene until somebody adds it */ wedge(): THREE.Mesh }
/** Once, after `create` */
export function makThings(body: Hero): MakThings {
  const s = body.body.s, node = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness }), beech = node(0xa67a48, 0.6), ash = node(0x8a683f, 0.6), pale = node(0xd0ab72, 0.7), steel = node(0xbcc3c4, 0.26, 0.85), brass = node(0xa9823c, 0.36, 0.8);
  const add = (on: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material): void => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; on.add(o); };
  // turned from one piece, as a carver's is: the head a bell, dented in the middle where it has struck
  const mallet = new THREE.Group(); mallet.name = 'mallet'; add(mallet, new THREE.LatheGeometry([[0, -0.085], [0.016, -0.082], [0.0185, -0.07], [0.0145, -0.04], [0.0155, 0.04], [0.017, 0.1], [0.04, 0.118], [0.056, 0.135], [0.0585, 0.19], [0.0565, 0.22], [0.061, 0.285], [0.054, 0.302], [0, 0.306]].map(([x, y]) => new THREE.Vector2(x, y)), 14), beech);
  const chisel = new THREE.Group(); chisel.name = 'chisel'; add(chisel, new THREE.CylinderGeometry(0.014, 0.0165, 0.15, 9), ash); add(chisel, new THREE.CylinderGeometry(0.0175, 0.0175, 0.018, 9).translate(0, -0.076, 0), brass); add(chisel, new THREE.CylinderGeometry(0.0125, 0.0155, 0.03, 9).translate(0, 0.088, 0), brass);
  const blade = new THREE.Shape(); blade.moveTo(-0.004, 0.1); blade.lineTo(-0.004, 0.44); blade.lineTo(0.004, 0.405); blade.lineTo(0.004, 0.1); blade.closePath(); add(chisel, new THREE.ExtrudeGeometry(blade, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015), steel);
  mallet.scale.setScalar(s * 1.05); chisel.scale.setScalar(s * 1.05); body.sockets.gripR.add(mallet); body.sockets.gripL.add(chisel);
  const side = new THREE.Shape(); side.moveTo(0, 0); side.lineTo(0.09, 0); side.lineTo(0.09, 0.004); side.lineTo(0, 0.026); side.closePath(); const cut = new THREE.ExtrudeGeometry(side, { depth: 0.03, bevelEnabled: false }).translate(-0.045, 0, -0.015).rotateY(-Math.PI / 2);
  return { mallet, chisel, wedge() { const o = new THREE.Mesh(cut, pale); o.name = 'wedge'; o.castShadow = o.receiveShadow = true; return o; } };
}
