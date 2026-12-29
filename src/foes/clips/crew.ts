// The company's roof crew and its market guards, after the approved picture of the cable car: a dark helmet, a slate jacket
// to the hip, a plate carrier, caps on shoulders and knees (hero/guard.ts), a stick with a live tip. Ho is one of them in his first week, in a yellow helmet that is too big;
// the sergeant is a head taller, in a peaked cap. Working people in working clothes. For src/yard/bodies.ts and the films.
import * as THREE from 'three/webgpu';
import type { GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';
import type { Guard } from '../../hero/guard';
import type { Hero } from '../../hero/hero';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
// (the company is slate blue with pale bands on chest, back and sleeves: they fight at dusk on a dark roof, and have to be seen at 20 m)
const SLATE = hex(0x748a9c), NAVY = hex(0x5c7088), DUSK = hex(0x596775), PITCH = hex(0x17181b), CARGO = hex(0x454c56), HAIR = hex(0x15130f), BRASS = hex(0x9a7b3f), YELLOW = hex(0xd9a520);
const GEAR = { shell: hex(0x434a52), web: hex(0x26292e), edge: hex(0x969ca0), band: hex(0xf2f6f6), glass: hex(0x45565f), line: YELLOW, knit: hex(0x1b1d20) };
const uniform = (coat: RGB, kit: Partial<Guard> = {}, more: Partial<Outfit> = {}): Outfit => ({
  coat: { col: coat, trim: CARGO, hem: 0.92, flare: 0.012, sleeve: 1.93, wide: 0.5, sash: null, belt: null }, trousers: CARGO, boots: { col: PITCH, top: 1.7, sole: 0.032 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'short' }, gloves: PITCH, guard: { ...GEAR, ...kit }, held: null, ...more,
});
/** the sergeant's coat, to the knee: he is known by it from afar */
const LONG = { col: DUSK, trim: CARGO, hem: 0.6, flare: 0.05, sleeve: 1.93, wide: 0.6, sash: null, belt: null };
/** where people have their shoulders (params.ts) */
const NECK = 0.008;

/** the crew: nobody has the face or the build of the man before him */
export const CREW: readonly GangRole[] = [
  { seed: 811, params: { sex: 0, age: 31, neck: NECK, height: 1.77, build: 0.3, muscle: 0.7, skin: 0.4, legRatio: 0, face: { jawWidth: 0.6, chin: 0.2, brow: 0.4, browTilt: 0.4, fat: 0.1, noseWidth: 0.4 } }, outfit: uniform(SLATE, { scuffed: 1.3 }) },
  { seed: 822, params: { sex: 0, age: 24, neck: NECK, height: 1.69, build: -0.45, muscle: 0.6, skin: 0.34, legRatio: 0.2, face: { jawWidth: 0, chin: 0.4, cheek: 0.4, brow: 0.1, browTilt: 0.5, fat: -0.4, eyeTilt: 0.3 } }, outfit: uniform(NAVY, { pouches: 2, mute: true }) },
  { seed: 833, params: { sex: 0, age: 44, neck: NECK, height: 1.8, build: 0.95, muscle: 0.6, skin: 0.46, legRatio: -0.2, face: { jawWidth: 0.9, chin: 0, brow: 0.7, browTilt: 0.3, fat: 0.5, noseWidth: 0.6 } }, outfit: uniform(DUSK, { up: true, pouches: 4, scuffed: 1.7 }) },
  { seed: 844, params: { sex: 1, age: 29, neck: NECK, height: 1.71, build: -0.15, muscle: 0.6, skin: 0.36, legRatio: 0.2, face: { jawWidth: 0.1, chin: 0.2, cheek: 0.5, brow: 0.1, browTilt: 0.4, fat: -0.2 } }, outfit: uniform(NAVY, { kneeless: true }) },
  { seed: 855, params: { sex: 0, age: 37, neck: NECK, height: 1.87, build: 0.1, muscle: 0.8, skin: 0.42, legRatio: 0.3, face: { jawWidth: 0.4, chin: 0.6, cheek: 0.3, brow: 0.5, browTilt: 0.6, fat: -0.3, noseLen: 0.4 } }, outfit: uniform(NAVY, { up: true, pouches: 2, scuffed: 1.4 }) },
];
/** the ones with a long gun: their glass down, four pouches, no caps on the shoulders where the stock lies */
export const GUNNERS: readonly GangRole[] = [
  { seed: 866, params: { sex: 0, age: 33, neck: NECK, height: 1.76, build: 0.1, muscle: 0.7, skin: 0.4, legRatio: 0.1, face: { jawWidth: 0.4, chin: 0.3, brow: 0.4, browTilt: 0.5, fat: -0.2 } }, outfit: uniform(SLATE, { pouches: 4, soft: true, scuffed: 1.2 }) },
  { seed: 877, params: { sex: 1, age: 27, neck: NECK, height: 1.7, build: -0.1, muscle: 0.6, skin: 0.35, legRatio: 0.2, face: { jawWidth: 0.1, chin: 0.2, cheek: 0.4, brow: 0.1, browTilt: 0.4, fat: -0.2 } }, outfit: uniform(DUSK, { pouches: 4, soft: true, up: true }) },
];
/** the men behind the shields: the company's heavy ones, muffled to the eyes, no pouches where the shield rubs */
export const SHIELDS: readonly GangRole[] = [
  { seed: 844, params: { sex: 0, age: 34, neck: NECK, height: 1.84, build: 0.55, muscle: 0.85, skin: 0.44, legRatio: 0, face: { jawWidth: 0.7, chin: 0.3, brow: 0.7, browTilt: 0.5, fat: 0.1, noseWidth: 0.5 } }, outfit: uniform(DUSK, { up: true, pouches: 0, scuffed: 1.8 }) },
  { seed: 855, params: { sex: 0, age: 28, neck: NECK, height: 1.79, build: 0.75, muscle: 0.8, skin: 0.38, legRatio: -0.1, face: { jawWidth: 0.5, chin: 0.2, brow: 0.6, browTilt: 0.6, fat: 0.3 } }, outfit: uniform(DUSK, { up: true, pouches: 0, mute: true, scuffed: 1.5 }) },
];
/** he threw the brake, and he is better than the five: broad, a lighter coat */
export const BRAKE: GangRole = { seed: 866, params: { sex: 0, age: 41, neck: NECK, height: 1.86, build: 0.6, muscle: 0.95, skin: 0.45, legRatio: 0, face: { jawWidth: 0.8, chin: 0.5, brow: 0.8, browTilt: 0.7, fat: 0, noseWidth: 0.5 } }, outfit: uniform(hex(0x6d747a)) };
/** the second man from the pylon, with a red wool band round his right wrist */
export const BAND: GangRole = { ...CREW[4] };
/** first week. His helmet is `lid` below: nobody had one in his size */
export const HO: GangRole = { seed: 877, params: { sex: 0, age: 18, neck: NECK, height: 1.68, build: -0.5, muscle: 0.3, skin: 0.36, legRatio: 0.2, headScale: 1.03, face: { jawWidth: -0.4, chin: 0.1, cheek: 0.2, brow: -0.2, browTilt: 0.1, fat: 0.1, eyeSize: 0.4, noseLen: -0.2 } }, outfit: uniform(hex(0x8494a0), { bare: true, soft: true, kneeless: true, mute: true, pouches: 2, shell: hex(0xb98a1c), scuffed: 0.3 }) };
export const SERGEANT: GangRole = { seed: 888, params: { sex: 0, age: 49, neck: NECK, height: 1.93, build: 0.9, muscle: 0.9, skin: 0.44, legRatio: -0.1, face: { jawWidth: 1, chin: 0.3, brow: 0.8, browTilt: 0.5, fat: 0.5, noseWidth: 0.6 } }, outfit: uniform(DUSK, { bare: true, long: true, pouches: 2, band: hex(0xe0b45a) }, { coat: { ...LONG }, cap: { col: PITCH, band: BRASS, peak: PITCH }, buttons: BRASS }) };

const STEEL = new THREE.MeshStandardNodeMaterial({ color: 0xb9c0c6, roughness: 0.32, metalness: 0.85 }), PAIL = new THREE.MeshStandardNodeMaterial({ color: 0x8f979d, roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide }), WOOD = new THREE.MeshStandardNodeMaterial({ color: 0x4a2f1c, roughness: 0.7 }), WOOL = new THREE.MeshStandardNodeMaterial({ color: 0xb3202a, roughness: 0.95 }), SHELL = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(...YELLOW), roughness: 0.42, side: THREE.DoubleSide });
const GASH = new THREE.MeshStandardNodeMaterial({ color: 0x5a0505, roughness: 0.18, side: THREE.DoubleSide }), BLOOD = new THREE.MeshStandardNodeMaterial({ color: 0x7c0f0d, roughness: 0.3, side: THREE.DoubleSide });
const hang = (body: Hero, bone: number, g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; body.bones[bone].add(mesh); return mesh; };
/** the ring on his belt that his line goes to: on Ho it is empty, and that is what the film shows */
export function ringOn(body: Hero): THREE.Mesh {
  const s = body.body.s, { id, restPos, restQ } = body.rig, ring = hang(body, id.hips, new THREE.TorusGeometry(0.034 * s, 0.006 * s, 8, 20), STEEL), back = restQ[id.hips].clone().invert();
  // (at the belt, on his left, in front of the hip)
  ring.position.set(0.135 * s, restPos[id.hips].y + 0.055 * s, 0.135 * s).sub(restPos[id.hips]).applyQuaternion(back); ring.quaternion.copy(back).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.75, 0)));
  return ring;
}
/** a red wool band round the right wrist: the second man from the pylon */
export function bandOn(body: Hero): THREE.Mesh {
  const s = body.body.s, { id, localPos } = body.rig, at = localPos[id.handR], band = hang(body, id.foreR, new THREE.CylinderGeometry(0.041 * s, 0.045 * s, 0.062 * s, 16, 1, true), WOOL);
  (band.material as THREE.MeshStandardNodeMaterial).side = THREE.DoubleSide;
  band.position.copy(at).multiplyScalar(0.86); band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), at.clone().normalize());
  return band;
}
/** a cut across the back of the hand above it, open and wet: `visible` once he has it */
export function cutOn(body: Hero): THREE.Object3D {
  const s = body.body.s, { id, restPos, restQ } = body.rig, down = restPos[id.handR].clone().sub(restPos[id.foreR]).normalize().applyQuaternion(restQ[id.handR].clone().invert()), g = new THREE.Group();
  const ring = (r: number, h: number, m: THREE.Material, tilt: number, at: number): void => { const o = hang(body, id.handR, new THREE.CylinderGeometry(r * s, r * s, h * s, 20, 1, true), m); o.castShadow = false; o.scale.z = 0.72; o.rotation.set(tilt, 0, tilt * 0.6); o.position.y = at * s; g.add(o); };
  ring(0.047, 0.013, GASH, 0.5, 0.055); ring(0.0462, 0.03, BLOOD, 0.35, 0.07);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), down); g.visible = false; body.bones[id.handR].add(g);
  return g;
}
/** Ho's helmet, a size too big, a little over one ear. `lid.rotation` is his to push straight */
export function lidOn(body: Hero): THREE.Object3D {
  const { id, m, restPos, restQ } = body.rig, k = m.hk, lid = new THREE.Group(), back = restQ[id.head].clone().invert(); lid.name = 'lid';
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.126 * k, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), SHELL), rim = new THREE.Mesh(new THREE.TorusGeometry(0.129 * k, 0.007 * k, 8, 30), SHELL), rib = new THREE.Mesh(new THREE.TorusGeometry(0.127 * k, 0.006 * k, 6, 20, Math.PI), SHELL);
  shell.scale.set(0.93, 1, 1.1); rim.rotation.x = Math.PI / 2; rim.scale.set(0.95, 1.12, 1); rib.rotation.y = Math.PI / 2; rib.scale.x = 1.1; rim.position.y = -0.008 * k;
  for (const o of [shell, rim, rib]) { o.castShadow = true; lid.add(o); }
  const turn = new THREE.Group(); turn.add(lid); lid.rotation.set(0.1, 0, 0.13);
  turn.position.set(0, m.headY + 0.1 * k, -0.008 * k).sub(restPos[id.head]).applyQuaternion(back); turn.quaternion.copy(back); body.bones[id.head].add(turn);
  return lid;
}
/** the helmet of a body that `worn` has dressed */
export const lidOf = (body: Hero): THREE.Object3D | undefined => body.bones[body.rig.id.head].getObjectByName('lid');
/** What Ho's helmet has inside, seen when he takes it off and holds it out: a dark padded lining, a band with a buckle, and tucked in behind the band a slice of a straw hat's
 *  brim, as long as a hand. `lid`: what `lidOn` gave, or the one he has on; the straw is a thing of its own, for whoever takes it out */
export function strawIn(body: Hero, lid: THREE.Object3D | undefined = lidOf(body)): THREE.Object3D {
  if (!lid) throw new Error('straw: he has no helmet on');
  const k = body.rig.m.hk, add = (on: THREE.Object3D, g: THREE.BufferGeometry, color: number, side: THREE.Side = THREE.FrontSide): THREE.Mesh => { const o = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color, roughness: 0.92, side })); o.receiveShadow = true; on.add(o); return o; };
  add(lid, new THREE.SphereGeometry(0.1195 * k, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.53), 0x34322f, THREE.BackSide).scale.set(0.93, 1, 1.1);
  const band = add(lid, new THREE.CylinderGeometry(0.115 * k, 0.1175 * k, 0.034 * k, 26, 1, true), 0x5b4636, THREE.DoubleSide); band.scale.set(0.93, 1, 1.1); band.position.y = 0.008 * k;
  // the slice: seven plaits of the brim one outside the other, cut straight on both sides, the outermost bound; it stands up behind the band at the back of his head
  const straw = new THREE.Group(); straw.name = 'straw';
  for (let i = 0; i < 7; i++) {
    const r = (0.2 + i * 0.0105) * k, n = 14, wide = 0.21, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(i === 6 ? 0x8a6a35 : i % 2 ? 0xc9a860 : 0xb8944d);
    for (let j = 0; j <= n; j++) { const a = (j / n - 0.5) * 2 * wide, up = 0.0011 * k * (j % 2 ? 1 : -1); for (const [d, z] of [[-0.0054, 0], [0, 0.0014], [0.0054, 0]] as const) { pos.push(Math.sin(a) * (r + d * k), Math.cos(a) * (r + d * k) - 0.2 * k, z * k + up); const h = 0.8 + 0.2 * ((j + i) % 2) - (d ? 0.18 : 0); col.push(c.r * h, c.g * h, c.b * h); } }
    for (let j = 0; j < n; j++) for (let e = 0; e < 2; e++) { const a = j * 3 + e; idx.push(a, a + 3, a + 4, a, a + 4, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; straw.add(o);
  }
  // (its inner end behind the band, its face to whoever looks into the helmet)
  straw.position.set(0.016 * k, 0.012 * k, -0.103 * k); straw.rotation.set(0.95, 0, 0.2); lid.add(straw);
  return straw;
}
/** the bucket for everybody's knives, in Ho's left hand */
export function bucketIn(body: Hero): THREE.Object3D {
  const s = body.body.s, g = new THREE.Group(), add = (geo: THREE.BufferGeometry, y: number, m: THREE.Material = STEEL): THREE.Mesh => { const mesh = new THREE.Mesh(geo, m); mesh.position.y = y * s; mesh.castShadow = true; g.add(mesh); return mesh; };
  const wall = add(new THREE.CylinderGeometry(0.135 * s, 0.1 * s, 0.25 * s, 24, 1, true), -0.3, PAIL); wall.receiveShadow = true;
  add(new THREE.CylinderGeometry(0.1 * s, 0.1 * s, 0.008 * s, 24), -0.42, PAIL); const rim = add(new THREE.TorusGeometry(0.135 * s, 0.006 * s, 8, 28), -0.175); rim.rotation.x = Math.PI / 2;
  const grip = add(new THREE.TorusGeometry(0.135 * s, 0.004 * s, 6, 20, Math.PI), -0.175); grip.scale.y = 1.25;
  // what he has taken in: three handles over the rim
  for (const [x, z, a] of [[0.05, 0.03, 0.35], [-0.04, 0.05, -0.3], [0.01, -0.06, 0.12]]) { const h = add(new THREE.CylinderGeometry(0.011 * s, 0.013 * s, 0.2 * s, 8), -0.17, WOOD); h.position.x = x * s; h.position.z = z * s; h.rotation.z = a; }
  // (it hangs straight down, whatever the hand does: whoever draws him calls `level` after his body)
  g.name = 'held'; body.sockets.gripL.add(g); g.userData.level = () => { body.sockets.gripL.getWorldQuaternion(g.quaternion).invert(); };
  return g;
}
/** what hangs on one of these besides his clothes. Once, after `create` */
export function worn(role: unknown, body: Hero): void {
  if (role === HO) lidOn(body);
  if (role === BAND) bandOn(body);
  if (role === HO || role === BAND || role === BRAKE || (CREW as readonly unknown[]).includes(role)) ringOn(body);
}
