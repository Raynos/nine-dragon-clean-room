// Chow, warden of nine hundred bunks (story-v2/bosses-and-zone.md; the rules of her fight are in chow.ts): fifty-five, small, in what one makes beds in.
// A brick red work smock, its sleeves rolled up over the elbow, because elbows are what she fights with; a webbing belt with the keys of four halls and the
// tags of the bunks; reading glasses on a cord, a faded blue cloth over her hair; socks and cloth slippers, so that nobody wakes. In each hand a bed-iron as long as her forearm.
import * as THREE from 'three/webgpu';
import { beltY, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import type { Boss } from './bodies';
import { kerchief, type Fit } from './kerchief';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const BRICK = hex(0x8c4a37), FADED = hex(0xa26450), LEGS = hex(0x3a3f45), WEB = hex(0x4a4334), BRASS = hex(0xa8843f), IRON = hex(0x777b7d), TAG = hex(0xd6cba9), HORN = hex(0x2c211b), CORD = hex(0x26282b), SHOE = hex(0x24262b), SOCK = hex(0x8d8a7c), HAIR = hex(0x3b3836), CLOTH = hex(0x4c6482), STRIPE = hex(0x8796a3);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), PI = Math.PI;

/** each sleeve in a thick roll above the elbow, its inside paler than its outside */
function rolled(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s;
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(), rows = [[0.7, 0.012], [0.705, 0.0215], [0.75, 0.0235], [0.785, 0.0205], [0.79, 0.0235], [0.84, 0.0235], [0.862, 0.018], [0.85, 0.006]] as const;
    g.tube(rows.map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i && i < rows.length - 1 ? 0.0016 * s * Math.sin(a * 3 + r.s! * 30) : 0), col: (_r, i, _a, o) => { const k = i === 3 ? 0.6 : i === rows.length - 1 ? 0.35 : 1; for (let j = 0; j < 3; j++) o[j] = FADED[j] * k; } }); g.smooth(m);
  }
}
/** what hangs on her: keys and tags at the left of the belt, glasses on their cord, a notebook in the pocket */
function carried(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, { chest, waist } = laid(W);
  const on = waist(0.85, yb - 0.035 * s, 0.03 * s), at = (x: number, y: number, z = 0): THREE.Vector3 => on(x * s, y * s, z * s, V());
  cord(g, Array.from({ length: 13 }, (_, i) => at(0.03 * Math.sin((i / 12) * PI * 2), 0.03 * Math.cos((i / 12) * PI * 2))), 0.0028 * s, MAT.metal, IRON, skin, 5);
  // (they hang fanned out from the lower half of the ring)
  for (const [i, a] of [-0.75, -0.35, 0.05, 0.45].entries()) {
    const x = 0.03 * Math.sin(a), y = -0.03 * Math.cos(a), dx = Math.sin(a * 0.6), dy = -Math.cos(a * 0.6), l = 0.052 + 0.008 * (i % 2), z = 0.003 + 0.003 * (i % 2), p = (d: number, e = 0): THREE.Vector3 => at(x + dx * d - dy * e, y + dy * d + dx * e, z);
    cord(g, [p(0), p(l)], 0.0034 * s, MAT.metal, i % 2 ? BRASS : IRON, skin, 5); cord(g, [p(l - 0.004), p(l - 0.004, 0.014)], 0.0036 * s, MAT.metal, i % 2 ? BRASS : IRON, skin, 4);
  }
  for (const [x, y] of [[-0.05, -0.06], [-0.062, -0.095]] as const) pad(g, waist(0.85 + x * 4, yb + (y - 0.01) * s, 0.032 * s), { w: 0.016 * s, h: 0.021 * s, n: 6, thick: 0.003 * s, mat: MAT.cloth, col: TAG, edge: dim(TAG, 0.6), skin, seg: 8 });
  // the notebook with who sleeps where
  pad(g, chest(0.085 * s, yb + 0.21 * s, 0.006 * s, false, 0.1), { w: 0.042 * s, h: 0.046 * s, n: 7, thick: 0.005 * s, mat: MAT.cloth, col: FADED, skin, seg: 12 }); pad(g, chest(0.085 * s, yb + 0.262 * s, 0.005 * s, false, 0.1), { w: 0.03 * s, h: 0.02 * s, n: 8, thick: 0.007 * s, mat: MAT.cloth, col: TAG, skin, seg: 8 });
  const front = chest(0, yb + 0.17 * s, 0.017 * s, false, 0.2), f = (x: number, y: number): THREE.Vector3 => front(x * s, y * s, 0, V());
  for (const sx of [1, -1]) {
    cord(g, [[0.066, 0.2], [0.064, 0.16], [0.056, 0.1], [0.045, 0.05], [0.036, 0.012]].map(([x, y]) => f(x * sx, y)), 0.0019 * s, MAT.cloth, CORD, skin, 4);
    cord(g, Array.from({ length: 11 }, (_, i) => f(sx * 0.021 + 0.0165 * Math.sin((i / 10) * PI * 2), 0.013 * Math.cos((i / 10) * PI * 2))), 0.0021 * s, MAT.polish, HORN, skin, 4);
  }
}
/** grey socks over the ends of the trousers, darned at the ankle */
function socks(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s;
  for (const sd of ['L', 'R'] as const) { const m = g.mark(); g.tube([[1.66, 0.004], [1.665, 0.0125], [1.71, 0.013], [1.74, 0.0095], [1.84, 0.009], [1.92, 0.011], [1.96, 0.007]].map(([t, e]) => ({ ...B.limbRing('leg', sd, t, e * s), s: t })), 12, { mat: MAT.wool, skin: (r, _i, _a, _p, o) => { B.limbSkin('leg', sd, r.s!, o); }, col: (r, _i, _a, o) => { const k = r.s! < 1.72 ? 0.8 : 1; for (let j = 0; j < 3; j++) o[j] = SOCK[j] * k; } }); g.smooth(m); }
}

const dressed = (fit: Fit) => (W: Wardrobe): void => { rolled(W); carried(W); socks(W); kerchief(W, fit, CLOTH, STRIPE); };
export const CHOW_BODY: Boss = {
  seed: 1217, params: { sex: 1, age: 55, neck: 0.012, height: 1.51, build: -0.2, muscle: 0.5, shoulders: 0.92, stoop: 0.6, skin: 0.46, legRatio: -0.04, hands: 1.06 },
  outfit: {
    coat: { col: BRICK, trim: dim(BRICK, 0.72), hem: 0.76, flare: 0.018, sleeve: 0.84, wide: 1.1, worn: FADED, sash: null, belt: WEB }, trousers: LEGS, legs: { end: 1.62, wide: 0.012 }, boots: { col: SHOE, top: 1.96, sole: 0.01, soleCol: TAG },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'bald' }, buttons: HORN, held: null,
  },
  fittings: dressed('built'),
};
/** the same for whoever puts her finished head on: the cloth lies close on it */
export const CHOW_HEAD_BODY: Boss = { ...CHOW_BODY, fittings: dressed('high') };

const LAID = (240 / 180) * Math.PI;
export interface ChowThings { /** a bed-iron in each hand, out of the bottom of the fist and back along the forearm, its hooked end at the elbow. One can be dropped, and handed back to her from a bunk */ left: THREE.Group; right: THREE.Group }
/** Once, after `create` */
export function chowThings(body: Hero): ChowThings {
  const s = body.body.s, iron = new THREE.MeshStandardNodeMaterial({ color: 0x6d7274, roughness: 0.45, metalness: 0.7 }), paint = new THREE.MeshStandardNodeMaterial({ color: 0x6f8a80, roughness: 0.6, metalness: 0.2 }), rag = new THREE.MeshStandardNodeMaterial({ color: 0xb5a98c, roughness: 0.95 });
  const make = (name: string): THREE.Group => {
    const o = new THREE.Group(); o.name = name; const add = (g: THREE.BufferGeometry, m: THREE.Material): void => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; o.add(q); };
    // an angle off the side of a bunk: two flat sides, green paint left on it where nobody's hand goes, bare iron at the end; rag wound round the grip
    add(new THREE.BoxGeometry(0.004, 0.36, 0.028).translate(0, 0.115, 0), paint); add(new THREE.BoxGeometry(0.022, 0.36, 0.004).translate(0.01, 0.115, -0.012), paint); add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.1, 8), rag);
    add(new THREE.BoxGeometry(0.0052, 0.055, 0.03).translate(0, 0.3, 0), iron); add(new THREE.BoxGeometry(0.0052, 0.016, 0.034).translate(0, 0.32, 0.028), iron); add(new THREE.BoxGeometry(0.0052, 0.03, 0.012).translate(0, 0.307, 0.04), iron); add(new THREE.BoxGeometry(0.0052, 0.02, 0.029).translate(0, -0.066, 0), iron);
    // (held the other way up, and laid back along her forearm to the elbow)
    o.rotation.x = LAID; o.scale.setScalar(s * 1.1); return o;
  };
  const left = make('iron L'), right = make('iron R'); body.sockets.gripL.add(left); body.sockets.gripR.add(right); return { left, right };
}
