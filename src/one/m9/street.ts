// The last street and its stair (mission 9), a place of its own till Riverside has it: a ledge of gold light over the river, gaming houses on one side and a rail on
// the other. At its end a winding gate stands across the last stair, and at the foot of the stair a steel door as wide as the street comes down.
//
// Metres, y up. He comes from +z and looks to -z, at the gate. Her house is on his left, the river on his right. The balcony hangs over the same river.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import { Set4 } from '../m4/build';
import { P, type Paint } from '../m4/paints';
import { companyLift } from './company';
import { fronts } from '../m8/fronts';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y, z), facing });
const plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more });
const STEPS = 24, RISE = 0.17, RUN = 0.34;
/** half the street's width and where it begins; the gate, its opening and the post one winds at; the stair's foot, and the steel door; her door; the balcony */
export const STREET = {
  half: 4, from: 24, gate: 0, open: 1.2, high: 2.3, post: V(1.75, 0, 0.75), top: -0.5, foot: V(0, -STEPS * RISE, -0.5 - STEPS * RUN), steel: -0.5 - STEPS * RUN - 6.5, tall: 3.2, door: V(-3.7, 0, 11), rail: V(0, 6, 40), family: V(-2.6, 0, 7.4), /** her tables on their sides across the street, from the left wall as far as x (m) */ tables: { z: 8.4, to: 3, high: 0.86, thick: 0.42 },
} as const;
/** what moves, by name; and the light of the candles, there from the first picture on and dark */
export const GATE = 'the winding gate', HANDLE = 'the handle in its socket', STEEL = 'the steel door', CANDLES = ['the candles at the gate', 'the candles on the balcony'] as const;

const light = (name: string, at: Vec): THREE.PointLight => { const l = new THREE.PointLight(0xffa24a, 0, 9, 1.7); l.name = name; l.castShadow = false; l.position.set(at.x, at.y, at.z); return l; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
/** bars as thick as a wrist, their points at the floor when it is down */
function gate(): THREE.Group {
  const g = new THREE.Group(), iron = new THREE.MeshStandardNodeMaterial({ color: 0x3b3a38, roughness: 0.55, metalness: 0.75 }), { open: o, high: h } = STREET;
  for (let i = 0; i < 9; i++) { const x = -o + 0.12 + (i * (2 * o - 0.24)) / 8; g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 10).translate(x, h / 2 + 0.06, 0), iron), mesh(new THREE.ConeGeometry(0.03, 0.08, 10).rotateX(Math.PI).translate(x, 0.04, 0), iron)); }
  for (const y of [0.35, 1.2, 2.1]) g.add(mesh(new THREE.BoxGeometry(2 * o, 0.07, 0.05).translate(0, y, 0), iron)); g.name = GATE; g.position.z = STREET.gate; return g;
}
/** a crank with its square end; it turns about its own z */
function handle(): THREE.Group {
  const g = new THREE.Group(), steel = new THREE.MeshStandardNodeMaterial({ color: 0x8b8f90, roughness: 0.35, metalness: 0.9 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x5a3417, roughness: 0.6 });
  g.add(mesh(new THREE.BoxGeometry(0.035, 0.035, 0.22).translate(0, 0, 0.08), steel), mesh(new THREE.BoxGeometry(0.05, 0.36, 0.025).translate(0, 0.16, 0.19), steel), mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 12).rotateX(Math.PI / 2).translate(0, 0.32, 0.28), wood)); g.name = HANDLE; g.position.set(STREET.post.x, 1.05, STREET.gate + 0.12); g.visible = false; return g;
}
/** Three of her tables, carried out and thrown over in the dark, with the cards that lay on them. Under the ground until then */
export const TABLES = 'her tables on their sides';
function tables(): THREE.Group {
  const g = new THREE.Group(), { half: X, tables: { z, to, high: h } } = STREET, r = dice(41), cloth = new THREE.MeshStandardNodeMaterial({ color: 0x4fae7c, roughness: 0.95 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x9a6236, roughness: 0.5 }), card = new THREE.MeshStandardNodeMaterial({ color: 0xf2ead4, roughness: 0.7 }), w = (to + X) / 3;
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Group(), long = w - 0.06; t.position.set(-X + w * (i + 0.5), 0, z + (r() - 0.5) * 0.16); t.rotation.y = (r() - 0.5) * 0.26;
    t.add(mesh(new THREE.BoxGeometry(long, h, 0.05).translate(0, h / 2, 0), wood), mesh(new THREE.BoxGeometry(long - 0.16, h - 0.16, 0.02).translate(0, h / 2, 0.031), cloth));
    for (const y of [0.03, h - 0.03]) t.add(mesh(new THREE.BoxGeometry(long, 0.06, 0.09).translate(0, y, 0.02), wood)); for (const x of [-1, 1]) t.add(mesh(new THREE.BoxGeometry(0.06, h, 0.09).translate(x * (long / 2 - 0.03), h / 2, 0.02), wood));
    for (const x of [-1, 1]) for (const y of [0.1, h - 0.1]) t.add(mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.62, 10).rotateX(-Math.PI / 2).translate(x * (long / 2 - 0.14), y, -0.33), wood)); g.add(t);
  }
  const cards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.063, 0.002, 0.088), card, 26), m = new THREE.Matrix4(); for (let i = 0; i < 26; i++) cards.setMatrixAt(i, m.makeRotationY(r() * 6).setPosition(-X + 0.4 + r() * (to + X), 0.004 + i * 0.0002, z + 0.25 + r() * r() * 2.2)); cards.frustumCulled = false; cards.receiveShadow = true;
  g.add(cards); g.name = TABLES; g.position.y = -60; return g;
}
function steelDoor(): THREE.Group {
  const g = new THREE.Group(), plate = new THREE.MeshStandardNodeMaterial({ color: 0x4d5357, roughness: 0.5, metalness: 0.7 }), warn = new THREE.MeshStandardNodeMaterial({ color: 0x9a7414, roughness: 0.7 }), w = 2 * STREET.half, h = STREET.tall;
  g.add(mesh(new THREE.BoxGeometry(w, h, 0.22).translate(0, h / 2, 0), plate), mesh(new THREE.BoxGeometry(w, 0.12, 0.26).translate(0, 0.06, 0), warn)); for (let i = 0; i < 9; i++) g.add(mesh(new THREE.BoxGeometry(0.09, h, 0.3).translate(-w / 2 + 0.4 + (i * (w - 0.8)) / 8, h / 2, 0), plate));
  g.name = STEEL; g.position.set(0, STREET.foot.y + STREET.tall, STREET.steel); return g;
}
/** the lamps of the far bank and the bridges, and what of them lies on the water. It goes out with the street */
export const FAR = 'the lamps of the riverside';
function far(): THREE.Object3D {
  const r = dice(77), n = 620, all = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), HUES = [0xffb054, 0xffc67a, 0xff8a4a, 0xff6f91];
  // (houses on the far bank, storey over storey, and under each lamp its long light on the water)
  for (let i = 0; i < n; i++) {
    const house = Math.floor(r() * 46), a = -1 + house * 0.056 + r() * 0.03, d = 120 + ((house * 37) % 90), x = 8 + Math.cos(a) * d, z = -Math.sin(a) * d + 6, y = -38 + Math.floor(r() * r() * (5 + (house * 7) % 9)) * 3.2, s = 0.4 + r() * 0.45; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2 + a); c.setHex(HUES[Math.floor(r() ** 2 * HUES.length)]).multiplyScalar(1.2 + r() * 1.6);
    all.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (1 + r() * 0.8), 1))); all.setColorAt(i, c); all.setMatrixAt(n + i, m.compose(new THREE.Vector3(x * 0.93, -40.4, z * 0.93), q, new THREE.Vector3(s * 1.3, 4 + r() * 5, 1))); all.setColorAt(n + i, c.multiplyScalar(0.045));
  }
  all.name = FAR; all.frustumCulled = false; return all;
}

/** The New Tower across the water. By day of this place it is one more dark house; when all else is out, three new floors of it are lit */
export const FLOORS = 'three new floors', LIT = 3 * 11 + 3 * 5;
function tower(): THREE.Group {
  const g = new THREE.Group(), X = 11, Z = 6, H = 76, dark = new THREE.Mesh(new THREE.BoxGeometry(2 * X, H, 2 * Z).translate(0, H / 2 - 40, 0), new THREE.MeshBasicNodeMaterial({ color: 0x06080c, fog: false })), on = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 2.1), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(3.4, 3.1, 2.5), side: THREE.DoubleSide, fog: false }), LIT), m = new THREE.Matrix4();
  let n = 0; for (let f = 0; f < 3; f++) { const y = H - 44 - f * 3.6; for (let i = 0; i < 11; i++) on.setMatrixAt(n++, m.makeTranslation(-X + 1 + i * 2, y, Z + 0.1)); for (let i = 0; i < 5; i++) on.setMatrixAt(n++, m.makeRotationY(Math.PI / 2).setPosition(-X - 0.1, y, -Z + 1.2 + i * 2.4)); }
  on.name = FLOORS; on.frustumCulled = dark.frustumCulled = false; on.count = 0; g.add(dark, on); g.position.set(112, 0, -112); g.rotation.y = -0.62; return g;
}
/** The sky over the river: a night with cloud, and next to nothing left of it when no lamp shines on it from below */
export const NIGHT = 'the night over the river', NIGHTS = { lit: 0x141a29, dark: 0x030406 } as const;
function night(): THREE.Mesh { const o = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.MeshBasicNodeMaterial({ color: NIGHTS.lit, side: THREE.BackSide, fog: false, depthWrite: false })); o.name = NIGHT; o.frustumCulled = false; o.renderOrder = -5; return o; }

export const street: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(919), { half: X, from: Z, open: O, foot, steel, tall, rail } = STREET, WARM = [1, 0.66, 0.32] as const, GOLD = plain([0.62, 0.38, 0.1], { metal: 1, wet: 0.6 }), { front, row } = fronts(s, r);
  s.floor(-X, X, 0, -0.5, Z, P.wetPaving, 1, { wet: true }); row('x', -X, X, Z, -1, () => 0);
  // left: houses that play for money, hers in the middle of them, with a red door and a step
  row('z', 13, Z, -X, 1, () => 0); front('z', 9, 13, -X, 1, 0, 7.4); row('z', -0.6, 9, -X, 1, () => 0); shape.box([-X, 0, 10.2], [-X + 0.1, 2.35, 11.8], P.red); for (const z of [10.35, 11.65]) shape.tube([[-X + 0.14, 0.9, z], [-X + 0.14, 1.3, z]], 0.02, GOLD, 8);
  s.box(-X, -X + 0.7, 0, 0.16, 9.9, 12.1, P.stone, { tone: 'floor' }); shape.sweep([[9.4, 0], [12.6, 0], [12.6, 0.1], [9.4, 0.1]].map(([a, b]) => [a - 11, b]), [[-X, 3, 11], [-X + 1.3, 2.75, 11]], P.tiles, { ends: true });
  // right: a rail over the river, posts of iron
  s.box(X - 0.12, X, 0, 1.05, -0.5, Z, P.iron, { unseen: true, clear: true }); for (const y of [0.35, 0.7, 1.05]) shape.tube([[X - 0.06, y, -0.5], [X - 0.06, y, Z]], y > 1 ? 0.035 : 0.018, P.iron, 8); for (let z = 0; z <= Z; z += 2) shape.tube([[X - 0.06, 0, z], [X - 0.06, 1.1, z]], 0.035, P.iron, 8);
  // the gate's wall, its opening and the winding post beside it
  for (const x of [-1, 1]) s.box(Math.min(x * O, x * X), Math.max(x * O, x * X), 0, 3.4, -0.5, 0.1, P.stone); s.box(-O, O, STREET.high + 0.2, 3.4, -0.5, 0.1, P.stone); shape.box([-X, 3.4, -0.7], [X, 3.56, 0.4], P.tiles); for (const x of [-O - 0.07, O + 0.07]) shape.box([x - 0.07, 0, -0.1], [x + 0.07, 3.3, 0.16], P.iron);
  shape.box([1.5, 0.75, 0.08], [2, 1.35, 0.2], P.iron, { bevel: 0.02 }); shape.box([1.71, 1.01, 0.2], [1.79, 1.09, 0.21], plain([0.01, 0.01, 0.01])); shape.tube([[1.62, 1.35, 0.14], [1.62, 3, 0.14], [1.1, 3.05, 0.1]], 0.02, P.iron, 6);
  // the stair between two walls, and the quay at its foot under the steel door
  s.stair(-O, O, 0, STREET.top, -1, STEPS, -RISE, RUN, P.stone, 0.8); for (const x of [-1, 1]) s.box(Math.min(x * O, x * (O + 0.6)), Math.max(x * O, x * (O + 0.6)), foot.y - 1, 1.2, foot.z, STREET.top, P.cast);
  s.floor(-X, X, foot.y, steel - 9, foot.z + 0.05, P.wetPaving, 1, { wet: true }); for (const x of [-1, 1]) { s.box(Math.min(x * X, x * (X + 0.5)), Math.max(x * X, x * (X + 0.5)), foot.y - 1, foot.y + 5.4, steel - 9, foot.z + 0.05, P.cast); s.box(Math.min(x * O, x * X), Math.max(x * O, x * X), foot.y, foot.y + 5.4, foot.z, foot.z + 0.4, P.cast); }
  s.box(-X, X, foot.y + tall, foot.y + tall + 2.2, steel - 0.3, steel + 0.3, P.cast); s.box(-X, X, foot.y, foot.y + tall, steel - 0.4, steel - 0.2, P.black, { unseen: true, clear: true });
  // (behind it the quay goes on: stalls, a few of them lit)
  for (let i = 0; i < 4; i++) { const x = -3 + i * 2, z = steel - 5 - (i % 2) * 1.6; shape.box([x - 0.7, foot.y, z - 0.5], [x + 0.7, foot.y + 0.9, z + 0.5], P.planks); shape.box([x - 0.9, foot.y + 2.1, z - 0.8], [x + 0.9, foot.y + 2.16, z + 0.8], P.cloth); s.lamp([x, foot.y + 1.8, z], WARM, 8, 6); }
  // lamps all along, strings of them over the street, awnings, and a packed bag by every door
  for (let z = 2; z < Z; z += 3.5) { s.lamp([-X + 0.5, 2.7, z], WARM, 20, 9); shape.tube([[-X + 0.02, 2.9, z], [-X + 0.5, 2.9, z]], 0.02, P.iron, 5); s.lamp([X - 0.4, 2.5, z + 1.7], WARM, 13, 7.5); shape.tube([[X - 0.1, 1, z + 1.7], [X - 0.1, 2.8, z + 1.7], [X - 0.4, 2.8, z + 1.7]], 0.025, P.iron, 6); }
  for (const z of [4, 9, 14, 19]) { shape.tube([[-X, 4.6, z], [0, 4, z + 0.3], [X, 3.4, z]], 0.012, P.iron, 5); for (let i = 1; i < 10; i++) { const k = i / 10, x = -X + 2 * X * k, y = 4.6 - 1.2 * k - 0.6 * 4 * k * (1 - k) * 0.5; shape.box([x - 0.05, y - 0.16, z + 0.12], [x + 0.05, y - 0.03, z + 0.22], plain([1, 0.62, 0.26], { glow: 0.6 })); } }
  const BAGS: readonly Paint[] = [P.wood, plain([0.24, 0.1, 0.07]), plain([0.08, 0.13, 0.2]), P.cloth]; for (const [i, z] of [1.6, 5.4, 9.4, 14.6, 18.2, 21.4].entries()) { const w = 0.3 + r() * 0.15, h = 0.32 + r() * 0.2, x = -X + 0.42; s.box(x - 0.16, x + 0.16, 0, h, z - w, z + w, BAGS[i % 4], { bevel: 0.03, clear: true }); shape.tube([[x, h, z - 0.1], [x, h + 0.07, z - 0.07], [x, h + 0.07, z + 0.07], [x, h, z + 0.1]], 0.012, P.iron, 5); }
  // the bags of the family of five, where they sit
  for (const [x, z] of [[-3, 6.4], [-2.2, 6.9], [-2.9, 8.2], [-2, 8]] as const) { s.box(x - 0.3, x + 0.3, 0, 0.42, z - 0.22, z + 0.22, BAGS[Math.floor(r() * 4)], { bevel: 0.04, clear: true }); }
  // the balcony of her house, a floor of its own over the river
  s.floor(-3.5, 3.5, rail.y, rail.z - 2.6, rail.z + 3, P.planks, 0.3); s.box(-3.5, 3.5, rail.y, rail.y + 3.6, rail.z + 3, rail.z + 3.5, P.plaster); shape.box([-0.7, rail.y, rail.z + 2.95], [0.7, rail.y + 2.2, rail.z + 3.02], P.red); shape.box([-3.8, rail.y + 3.1, rail.z - 0.2], [3.8, rail.y + 3.2, rail.z + 3.4], P.tiles);
  s.box(-3.5, 3.5, rail.y, rail.y + 1.05, rail.z - 2.7, rail.z - 2.6, P.wood, { unseen: true, clear: true }); for (const x of [-3.5, 3.5]) s.box(x - 0.05, x + 0.05, rail.y, rail.y + 1.05, rail.z - 2.7, rail.z + 3, P.wood, { unseen: true, clear: true });
  for (const [a, b] of [[[-3.5, -2.65], [3.5, -2.65]], [[-3.5, -2.65], [-3.5, 3]], [[3.5, -2.65], [3.5, 3]]] as const) for (const y of [0.12, 1.02]) shape.tube([[a[0], rail.y + y, rail.z + a[1]], [b[0], rail.y + y, rail.z + b[1]]], y > 1 ? 0.045 : 0.03, P.red, 8); for (let i = 0; i <= 28; i++) shape.tube([[-3.5 + i * 0.25, rail.y + 0.12, rail.z - 2.65], [-3.5 + i * 0.25, rail.y + 1.02, rail.z - 2.65]], 0.016, P.red, 6);
  const water = mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(120, -41, 0), new THREE.MeshStandardNodeMaterial({ color: 0x05080b, roughness: 0.25 })); water.castShadow = false;
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, wet: 0.012, lights: { clock: 22.6, open: 0.3, faces: 1.7 },
    things: [gate(), handle(), tables(), steelDoor(), companyLift(), night(), tower(), far(), water, light(CANDLES[0], V(-1.2, 1.3, 2)), light(CANDLES[1], V(-2.2, rail.y + 0.9, rail.z + 0.6))],
    marks: { start: mark(0, 0, 21), gate: mark(0.6, 0, 6), house: mark(-3, 0, 11, Math.PI / 2), balcony: mark(0, rail.y, rail.z + 0.9), rail: mark(0, rail.y, rail.z - 1.9) }, box: { min: V(-X, foot.y - 0.5, steel), max: V(X, 2, Z) },
  };
};
