// General Mok, who guards the way to the top (story-v2/missions/m16-m20.md, M17): a sword master, so his clothes are the old ones, worn and practical. A grey
// robe to the shin over a pale inner collar, a broad dark sash, the sleeves tied back with a cord that crosses between his shoulders, cloth shoes. One plain sword in
// its sheath through the sash at his left, and from the sheath's cord hangs the big iron key. The sheath, the sword and the key are things of their own.
import * as THREE from 'three/webgpu';
import { beltY, coatRing, dressRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp } from '../../hero/rng';
import type { Boss } from './bodies';
import { tied } from './lo-body';
import { hangs } from './sung-body';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const GREY = hex(0x83888a), EDGE = hex(0x5a5f63), INNER = hex(0xd9d4c6), SASH = hex(0x272c38), LEGS = hex(0x3b3e44), CORD = hex(0x343b4c), SHOE = hex(0x1d1d20), SOLE = hex(0xcfc8b6), WORN = hex(0x6b6f70), HAIR = hex(0x6d6b68);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** the inner robe shows as a pale line inside the collar and down to where the grey one closes; the sash has a second turn and a flat knot at his right */
function folded(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, top = neckLine(W), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  for (const [sx, low] of [[1, 0.2], [-1, 0.115]] as const) cord(g, Array.from({ length: 7 }, (_, i) => { const u = i / 6, y = lerp(top + 0.008 * s, top - low * s, u), r = dressRing(W, y), x = sx * lerp(0.05, sx > 0 ? -0.03 : 0.012, u) * s; return g.ringPoint(r, Math.asin(Math.max(-1, Math.min(1, x / r.rx))), 0.005 * s, V()); }), 0.0068 * s, MAT.cloth, INNER, skin, 6);
  const yb = beltY(B); for (const [d, k] of [[0.022, 1.5], [-0.024, 1.5]] as const) cord(g, Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return g.ringPoint(coatRing(B, yb + (d + 0.006 * Math.sin(a + 1)) * s), a, 0.02 * s, V()); }), 0.0035 * s, MAT.cloth, dim(SASH, k), skin, 4);
}

export const MOK_BODY: Boss = {
  seed: 1228, params: { sex: 0, age: 62, neck: 0.011, height: 1.79, build: 0.05, muscle: 0.7, shoulders: 1.04, skin: 0.44, legRatio: 0.01 },
  outfit: {
    coat: { col: GREY, trim: EDGE, hem: 0.27, flare: 0.1, pressed: true, sleeve: 1.02, wide: 1.4, worn: WORN, sash: SASH, belt: null }, trousers: LEGS, boots: { col: SHOE, top: 1.96, sole: 0.016, soleCol: SOLE },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'bun', cut: 'knot', grey: 0.6 }, held: null,
  },
  fittings: (W) => { for (let i = 0; i < W.cloth.col.length; i++) if (i % 4 < 3) W.cloth.col[i] *= 0.78; folded(W); tied(W, CORD); },
};

export interface MokThings {
  /** at his left hip until `wears('right')`, its mouth forward; the hilt stands out of it until he draws */ sheath: THREE.Group;
  /** the drawn sword, right hand unless told, the blade along +y; not seen before `draws(true)` */ sword: THREE.Group;
  /** on the sheath's cord. He gives it away at the end */ key: THREE.Group;
  /** sword in the hand, or home; in the hand he drew it with last, unless one is named. Its hand may change while it is out */ draws(out: boolean, hand?: 'left' | 'right'): void;
  /** turns the sheath round to the other hip, and the key goes with it: at his right hip it is the left hand that draws */ wears(at: 'left' | 'right'): void;
}
/** Once, after `create` */
export function mokThings(body: Hero): MokThings {
  const s = body.body.s, B = body.body, node = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness }), steel = node(0xccd2d3, 0.18, 0.9), iron = node(0x3f4447, 0.55, 0.65), lacquer = node(0x26231f, 0.35), grip = node(0x2a3040, 0.85), blue = node(0x343b4c, 0.9);
  const add = (on: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material): void => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; on.add(o); };
  const hilt = (on: THREE.Object3D): void => { add(on, new THREE.CylinderGeometry(0.0125, 0.0135, 0.21, 9).scale(0.85, 1, 1.25), grip); add(on, new THREE.CylinderGeometry(0.0155, 0.0145, 0.018, 9).scale(0.9, 1, 1.25).translate(0, -0.112, 0), iron); add(on, new THREE.CylinderGeometry(0.033, 0.033, 0.008, 16).scale(0.72, 1, 1.05).translate(0, 0.108, 0), iron); };
  const edge = new THREE.Shape(); edge.moveTo(-0.0125, 0); edge.lineTo(-0.0095, 0.74); edge.lineTo(0, 0.785); edge.lineTo(0.0095, 0.74); edge.lineTo(0.0125, 0); edge.closePath();
  const sword = new THREE.Group(); sword.name = 'sword'; hilt(sword); add(sword, new THREE.ExtrudeGeometry(edge, { depth: 0.0008, bevelEnabled: true, bevelThickness: 0.0024, bevelSize: 0.0035, bevelSegments: 1 }).translate(0, 0.112, -0.0004).rotateY(-Math.PI / 2), steel);
  // the sheath runs down -y from its mouth at the origin; the hilt in it points up +y
  const sheath = new THREE.Group(), home = new THREE.Group(), key = new THREE.Group(); sheath.name = 'sheath'; key.name = 'key'; add(sheath, new THREE.CylinderGeometry(0.0185, 0.015, 0.83, 10).scale(0.62, 1, 1.2).translate(0, -0.415, 0), lacquer); for (const [y, h] of [[-0.014, 0.028], [-0.81, 0.045]]) add(sheath, new THREE.CylinderGeometry(0.0198, 0.0192, h, 10).scale(0.66, 1, 1.2).translate(0, y, 0), iron);
  hilt(home); home.rotation.x = Math.PI; home.position.y = 0.112; sheath.add(home); add(sheath, new THREE.TorusGeometry(0.019, 0.005, 5, 14).rotateX(Math.PI / 2).scale(0.75, 1, 1.25).translate(0, -0.15, 0), blue);
  // the key: as long as his hand, a ring, a round shank, two wards
  add(key, new THREE.CylinderGeometry(0.0024, 0.0024, 0.075, 5).translate(0, -0.037, 0), blue); add(key, new THREE.TorusGeometry(0.021, 0.0052, 6, 16).translate(0, -0.094, 0), iron); add(key, new THREE.CylinderGeometry(0.006, 0.0066, 0.125, 8).translate(0, -0.177, 0), iron); add(key, new THREE.BoxGeometry(0.036, 0.013, 0.007).translate(0.02, -0.232, 0), iron); add(key, new THREE.BoxGeometry(0.027, 0.012, 0.007).translate(0.016, -0.207, 0), iron);
  for (const o of [sword, sheath, key]) o.scale.setScalar(s * 1.05); body.sockets.gripR.add(sword); sword.visible = false;
  // (through the sash: the mouth before his hip, the end behind him and lower)
  const ring = coatRing(B, beltY(B)), wears = (side: 'left' | 'right'): void => {
    const x = side === 'left' ? 1 : -1, at = V(x * (ring.rx + 0.022 * s), beltY(B) + 0.03 * s, ring.c.z + 0.1 * s), down = V(x * 0.1, -0.52, -0.85).normalize();
    sheath.position.copy(at); sheath.quaternion.setFromUnitVectors(V(0, -1, 0), down); hangs(body, body.rig.id.hips, sheath);
    key.position.copy(at).addScaledVector(down, 0.158 * s).add(V(x * 0.02 * s, -0.018 * s, 0)); key.rotation.set(0, x * 1.3, 0); hangs(body, body.rig.id.hips, key);
  };
  wears('left');
  return { sheath, sword, key, wears, draws(out, hand) { if (hand) body.sockets[hand === 'left' ? 'gripL' : 'gripR'].add(sword); sword.visible = out; home.visible = !out; } };
}
