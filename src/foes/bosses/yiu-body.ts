// Mrs Yiu, who drives the lift in the Well (story-v2/bosses-and-zone.md): sixty-one, forty-two years at one brass lever. A grey cardigan, open over a
// pale blouse, its pockets pulled out of shape; one leather glove, on the hand for the lever, its cuff over the wool; dark trousers, flat shoes to
// stand in all day. In her other hand the landing hook, with which she pulls the platform in to the edge: a thing of its own.
import * as THREE from 'three/webgpu';
import { madeOf } from '../../hero/chest';
import { coatRing, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, pad, type On } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { clamp } from '../../hero/rng';
import type { Boss } from './bodies';
import { opened, shirt, type Jacket } from './shing-body';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const WOOL = hex(0x7d8286), RIB = hex(0x666b70), BLOUSE = hex(0xcfc6b2), SEAM = hex(0x9b9280), LEGS = hex(0x2b2e36), HIDE = hex(0x573722), WORN = hex(0x7d5835), HORN = hex(0x3a322b), SHOE = hex(0x1f1c1b), SOLE = hex(0x5a5248), HAIR = hex(0x8f8f8e);
const skinOf = (W: Wardrobe) => (p: THREE.Vector3, o: Skin): void => { W.B.torsoSkin(p, o); };

/** ribbed bands down both edges and round the hem, five buttons on her left edge, and two pockets that have held a flask and a ring of keys for years */
function knitted(W: Wardrobe, J: Jacket): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, skin = skinOf(W);
  for (const e of J.edges) cord(g, e, 0.0085 * s, MAT.wool, RIB, skin, 6);
  const left = J.edges[0], top = left[left.length - 1].y;
  for (const d of [0.13, 0.215, 0.3, 0.385, 0.47]) {
    let i = 1; while (i < left.length - 1 && left[i].y < top - d * s) i++; const a = left[i - 1], b = left[i], c = a.clone().lerp(b, clamp((top - d * s - a.y) / (b.y - a.y || 1), 0, 1));
    const on: On = (x, y, lift, o) => o.set(c.x + x, c.y + y, c.z + 0.0075 * s + lift); pad(g, on, { w: 0.0085 * s, h: 0.0085 * s, n: 2, thick: 0.0035 * s, mat: MAT.polish, col: HORN, skin, seg: 10 });
  }
  // (the points of trunk and hem that hang lowest turn into the band)
  const [from, to] = J.trunk[1]; for (let v = from; v < to; v++) if (g.pos[v * 3 + 1] < J.hem + 0.045 * s) for (let j = 0; j < 3; j++) g.col[v * 4 + j] = RIB[j] * (0.94 + 0.08 * Math.sin(v * 2.4));
  const y0 = M.hipY + 0.035 * s, ring = coatRing(B, Math.max(y0, M.hipY));
  for (const side of [1, -1]) {
    const a0 = side * 0.72, on = (dy: number, off: number): On => (x, y, lift, o) => { const r = coatRing(B, Math.max(y0 + dy + y, M.hipY - 0.02 * s)); r.c.y = y0 + dy + y; return g.ringPoint(r, a0 + x / ((ring.rx + ring.rz) / 2), off * s + lift, o); };
    pad(g, on(0, 0.024), { w: 0.052 * s, h: 0.056 * s, n: 5, thick: 0.007 * s, crown: 0.006 * s, mat: MAT.wool, col: WOOL, edge: RIB, skin, seg: 14 }); pad(g, on(0.05 * s, 0.03), { w: 0.052 * s, h: 0.011 * s, n: 6, thick: 0.006 * s, mat: MAT.wool, col: RIB, skin, seg: 10 });
  }
}
/** the glove's cuff goes over the wool, rubbed pale where the lever's guard runs along it */
function cuffed(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, m = g.mark();
  g.tube([[1.46, 0.014], [1.465, 0.027], [1.5, 0.0275], [1.66, 0.0225], [1.82, 0.0145], [1.93, 0.0095], [1.98, 0.0055]].map(([t, e]) => ({ ...B.limbRing('arm', 'L', t, e * s), s: t })), 16, { mat: MAT.leather, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', 'L', r.s!, o); }, col: (r, i, a, o) => { const k = i < 3 ? 1 : 0.5 + 0.5 * Math.sin(a * 2 + 1); for (let j = 0; j < 3; j++) o[j] = i < 3 ? WORN[j] : HIDE[j] + (WORN[j] - HIDE[j]) * 0.4 * k * (r.s! < 1.9 ? 1 : 0); } }); g.smooth(m);
}

export const YIU_BODY: Boss = {
  seed: 1216, params: { sex: 1, age: 61, neck: 0.012, height: 1.6, build: 0.12, muscle: 0.4, shoulders: 1.02, skin: 0.4, legRatio: -0.03 },
  outfit: {
    coat: { col: WOOL, trim: RIB, hem: 0.89, flare: 0.004, sleeve: 1.84, wide: 1.08, sash: null, belt: null }, trousers: LEGS, boots: { col: SHOE, top: 1.8, sole: 0.018, soleCol: SOLE }, gloves: HIDE, gloveOn: 'L',
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', cut: 'parted', grey: 0.75 }, held: null,
  },
  fittings: (W) => { const J = opened(W, WOOL, 0.1); madeOf(W, MAT.wool, WOOL, RIB); shirt(W, BLOUSE, SEAM, 0.03); knitted(W, J); cuffed(W); },
};

export interface YiuThings { /** the landing hook, in her right hand: its shaft along y, the iron at the upper end, the hook's mouth towards +z */ hook: THREE.Group }
/** Once, after `create` */
export function yiuThings(body: Hero): YiuThings {
  const s = body.body.s, ash = new THREE.MeshStandardNodeMaterial({ color: 0x8a6a42, roughness: 0.62 }), steel = new THREE.MeshStandardNodeMaterial({ color: 0xa9b0b2, roughness: 0.34, metalness: 0.8 }), brass = new THREE.MeshStandardNodeMaterial({ color: 0xa67c33, roughness: 0.4, metalness: 0.75 }), hide = new THREE.MeshStandardNodeMaterial({ color: 0x3b2719, roughness: 0.8 });
  const hook = new THREE.Group(); hook.name = 'landing hook'; const add = (g: THREE.BufferGeometry, m: THREE.Material): void => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; hook.add(o); };
  // a metre and a quarter, held a third of the way up; bound where her hand has been for forty-two years
  add(new THREE.CylinderGeometry(0.0125, 0.0145, 1.2, 9).translate(0, 0.27, 0), ash); add(new THREE.CylinderGeometry(0.0162, 0.0162, 0.17, 9), hide); add(new THREE.CylinderGeometry(0.0165, 0.0175, 0.035, 9).translate(0, -0.325, 0), brass); add(new THREE.CylinderGeometry(0.0145, 0.0155, 0.11, 9).translate(0, 0.84, 0), steel); add(new THREE.CylinderGeometry(0.0172, 0.0172, 0.014, 9).translate(0, 0.785, 0), brass);
  // a blunt spike straight on, to push away with, and a hook that bends back beside it, to pull with
  add(new THREE.CylinderGeometry(0.0045, 0.0125, 0.12, 7).translate(0, 0.955, 0), steel);
  const path = new THREE.CatmullRomCurve3([[0.87, 0], [0.91, 0.022], [0.945, 0.06], [0.94, 0.1], [0.9, 0.118], [0.85, 0.112], [0.825, 0.1]].map(([y, z]) => new THREE.Vector3(0, y, z))); const bent = new THREE.TubeGeometry(path, 16, 0.0085, 7), P = bent.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= 16; i++) { path.getPointAt(i / 16, c); const k = 1 - 0.8 * Math.max(0, (i - 10) / 6); for (let j = 0; j <= 7; j++) { const v = i * 8 + j; P.setXYZ(v, c.x + (P.getX(v) - c.x) * k, c.y + (P.getY(v) - c.y) * k, c.z + (P.getZ(v) - c.z) * k); } } bent.computeVertexNormals(); add(bent, steel);
  hook.scale.setScalar(s * 1.08); body.sockets.gripR.add(hook); return { hook };
}
