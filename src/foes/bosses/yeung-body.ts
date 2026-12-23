// Yeung, house steward in the Four Towers (story-v2/bosses-and-zone.md): sixty-three, white hair cut very short, soft shoes nobody hears. A black jacket,
// brushed every morning, open over a grey waistcoat, a white shirt and a narrow black tie; a hand's breadth of white cuff. In his left hand a cup of tea, full
// to the lip, in his right a sword without any ornament. Both are things of their own.
import * as THREE from 'three/webgpu';
import { beltY, dressRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, pad, type On } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { clamp } from '../../hero/rng';
import type { Boss } from './bodies';
import { opened, shirt, type Jacket } from './shing-body';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const BLACK = hex(0x212226), SILK = hex(0x34363c), LINEN = hex(0xe4e0d5), GREY = hex(0x74777b), SEAM = hex(0x55585c), TIE = hex(0x18181b), LEGS = hex(0x26272b), SHOE = hex(0x17161a), PEARL = hex(0xcfcabb), HAIR = hex(0xdedbd4);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** the shirt below the breast is a waistcoat, cut to a V; a tie goes down into it; silk along the jacket's edges, a white cuff at each wrist */
function served(W: Wardrobe, J: Jacket, from: number): void {
  const { B, gear: g } = W, s = B.s, top = neckLine(W), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, low = top - 0.17 * s, yb = beltY(B);
  for (let v = from; v < g.verts; v++) if (g.mat[v] === MAT.cloth && g.pos[v * 3 + 1] < low + Math.abs(g.pos[v * 3]) * 2.2) for (let j = 0; j < 3; j++) g.col[v * 4 + j] *= GREY[j] / LINEN[j];
  const on = (y0: number, off: number): On => (x, y, lift, o) => { const r = dressRing(W, y0 + y, -0.0085 * s); return g.ringPoint(r, Math.asin(clamp(x / r.rx, -1, 1)), off * s + lift, o); }, at = (x: number, y: number, off: number): THREE.Vector3 => on(y, off)(x * s, 0, 0, V());
  // (the edges of the V, sewn double)
  for (const sx of [1, -1]) cord(g, [0, 0.25, 0.5, 0.75, 1].map((u) => at(sx * 0.036 * u, low + 0.036 * 2.2 * u * s, 0.003)), 0.0035 * s, MAT.cloth, SEAM, skin, 5);
  for (const d of [0.02, 0.075, 0.13, 0.185]) if (low - d * s > yb - 0.06 * s) pad(g, on(low - d * s, 0.002), { w: 0.0062 * s, h: 0.0062 * s, n: 2, thick: 0.003 * s, mat: MAT.polish, col: SEAM, skin, seg: 8 });
  pad(g, on(top - 0.026 * s, 0.004), { w: 0.0135 * s, h: 0.015 * s, n: 3.5, thick: 0.009 * s, mat: MAT.silk, col: TIE, skin, seg: 10 }); pad(g, on(top - 0.108 * s, 0.003), { w: 0.0155 * s, h: 0.072 * s, n: 7, thick: 0.004 * s, mat: MAT.silk, col: TIE, skin, seg: 12 });
  for (const e of J.edges) cord(g, e, 0.0052 * s, MAT.silk, SILK, skin, 6);
  for (const sd of ['L', 'R'] as const) { const m = g.mark(); g.tube([[1.76, 0.006], [1.77, 0.0105], [1.875, 0.0105], [1.88, 0.008], [1.865, 0.002]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, col: (_r, i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = LINEN[j] * (i === 4 ? 0.4 : 1); } }); g.smooth(m); pad(g, (x, y, lift, o) => { const r = B.limbRing('arm', sd, 1.845 - y / (0.25 * s), 0.0105 * s); return g.ringPoint(r, (sd === 'L' ? 1 : -1) * 1.5 + x / r.rx, lift, o); }, { w: 0.005 * s, h: 0.005 * s, n: 2, thick: 0.003 * s, mat: MAT.polish, col: PEARL, skin: (_p, o) => { B.limbSkin('arm', sd, 1.845, o); }, seg: 8 }); }
}

export const YEUNG_BODY: Boss = {
  seed: 1220, params: { sex: 0, age: 63, neck: 0.011, height: 1.76, build: -0.45, muscle: 0.2, shoulders: 0.89, skin: 0.36, legRatio: 0.02 },
  outfit: {
    coat: { col: BLACK, trim: SILK, hem: 0.89, flare: 0.003, sleeve: 1.78, pressed: true, wide: 0.96, sash: null, belt: null }, trousers: LEGS, boots: { col: SHOE, top: 1.8, sole: 0.012, polished: true },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', cut: 'crop', grey: 1 }, held: null,
  },
  fittings: (W) => { const J = opened(W, BLACK, 0.11), from = W.gear.verts; shirt(W, LINEN, LINEN.map((c) => c * 0.8) as RGB, 0.03); served(W, J, from); },
};

export interface YeungThings {
  /** left hand, its mouth up, 0.07 m above the fist */ cup: THREE.Group;
  /** the tea in it: lean its x and z (radians, a tenth or two) against the way he is about to go. Hidden once it is spilt */ tea: THREE.Mesh;
  /** right hand, the blade along +y */ sword: THREE.Group;
  /** every frame, after the bones: the cup stands upright, whatever his hand does */ hangs(): void;
}
/** Once, after `create` */
export function yeungThings(body: Hero): YeungThings {
  const s = body.body.s, node = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness }), china = node(0xeeece4, 0.22), blue = node(0x2f4f86, 0.3), brew = node(0x8a4e1c, 0.08), steel = node(0xc6cccd, 0.22, 0.85), dull = node(0x4a4d50, 0.45, 0.7), black = node(0x1c1b1e, 0.75);
  china.side = THREE.DoubleSide; const add = (on: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; on.add(o); return o; };
  const cup = new THREE.Group(); cup.name = 'cup'; const cut = [[0.0, 0.002], [0.02, 0.002], [0.021, 0], [0.024, 0], [0.024, 0.008], [0.036, 0.02], [0.043, 0.04], [0.046, 0.062], [0.0475, 0.066], [0.0445, 0.066], [0.041, 0.042], [0.033, 0.022], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
  add(cup, new THREE.LatheGeometry(cut, 20), china); add(cup, new THREE.TorusGeometry(0.0462, 0.0013, 4, 22).rotateX(Math.PI / 2).translate(0, 0.057, 0), blue); const tea = add(cup, new THREE.CircleGeometry(0.0435, 20).rotateX(-Math.PI / 2), brew); tea.position.y = 0.0625; tea.castShadow = false;
  // a straight blade, a plain round guard, black cord on the grip
  const sword = new THREE.Group(); sword.name = 'sword'; const edge = new THREE.Shape(); edge.moveTo(-0.0125, 0); edge.lineTo(-0.0095, 0.71); edge.lineTo(0, 0.76); edge.lineTo(0.0095, 0.71); edge.lineTo(0.0125, 0); edge.closePath();
  add(sword, new THREE.ExtrudeGeometry(edge, { depth: 0.0008, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0035, bevelSegments: 1 }).translate(0, 0.09, -0.0004).rotateY(-Math.PI / 2), steel); add(sword, new THREE.CylinderGeometry(0.03, 0.03, 0.007, 16).scale(0.62, 1, 1).translate(0, 0.083, 0), dull); add(sword, new THREE.CylinderGeometry(0.0118, 0.0128, 0.17, 9).scale(0.85, 1, 1.2), black); add(sword, new THREE.CylinderGeometry(0.0145, 0.012, 0.016, 9).translate(0, -0.092, 0), dull);
  cup.scale.setScalar(s); sword.scale.setScalar(s); body.sockets.gripL.add(cup); body.sockets.gripR.add(sword);
  const P = new THREE.Quaternion(), up = V(0, 1, 0);
  // (between thumb and fingers, over the fist: a little up in the world, not along the hand)
  return { cup, tea, sword, hangs() { if (!cup.parent) return; cup.parent.getWorldQuaternion(P).invert(); cup.quaternion.copy(P); cup.position.copy(up).applyQuaternion(P).multiplyScalar(0.022 * s); } };
}
