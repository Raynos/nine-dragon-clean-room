// The company's roof crew and its market guards, after the approved picture of the cable car: a black helmet, a dark uniform
// to the hip, a padded vest, a stick with a live tip. Ho is one of them in his first week, in a yellow helmet that is too big;
// the sergeant is a head taller, in a peaked cap. Working people in working clothes. For src/yard/bodies.ts and the films.
import * as THREE from 'three/webgpu';
import type { GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';
import type { Hero } from '../../hero/hero';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const COAL = hex(0x2a2e35), NAVY = hex(0x333b47), PITCH = hex(0x17191d), RIB = hex(0x3d434c), HAIR = hex(0x15130f), BRASS = hex(0x9a7b3f), YELLOW = hex(0xd9a520);
/** (the line over the helmet's crown and round the vest's foot is a strip of dull tape: nothing on them shines but the stick) */
const TAPE = hex(0x565d66);
const PLATE = { col: hex(0x3a3f47), edge: hex(0x7d7a72), glass: hex(0x26384f) };
const uniform = (coat: RGB, more: Partial<Outfit> = {}): Outfit => ({
  coat: { col: coat, trim: PITCH, hem: 0.74, flare: 0.05, sleeve: 1.9, sash: null, belt: PITCH }, trousers: PITCH, boots: { col: PITCH, top: 1.5, sole: 0.03 }, bracers: PITCH, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'short' }, riot: PLATE, vest: { col: PITCH, rib: RIB, glow: TAPE }, held: null, ...more,
});

/** the crew: nobody has the face or the build of the man before him */
export const CREW: readonly GangRole[] = [
  { seed: 811, params: { sex: 0, age: 31, height: 1.77, build: 0.3, muscle: 0.7, skin: 0.4, legRatio: 0, face: { jawWidth: 0.6, chin: 0.2, brow: 0.4, browTilt: 0.4, fat: 0.1, noseWidth: 0.4 } }, outfit: uniform(COAL) },
  { seed: 822, params: { sex: 0, age: 24, height: 1.72, build: -0.2, muscle: 0.6, skin: 0.34, legRatio: 0.2, face: { jawWidth: 0, chin: 0.4, cheek: 0.4, brow: 0.1, browTilt: 0.5, fat: -0.4, eyeTilt: 0.3 } }, outfit: uniform(NAVY) },
  { seed: 833, params: { sex: 0, age: 44, height: 1.8, build: 0.7, muscle: 0.6, skin: 0.46, legRatio: -0.2, face: { jawWidth: 0.9, chin: 0, brow: 0.7, browTilt: 0.3, fat: 0.5, noseWidth: 0.6 } }, outfit: uniform(COAL) },
  { seed: 844, params: { sex: 1, age: 29, height: 1.74, build: 0, muscle: 0.6, skin: 0.36, legRatio: 0.2, face: { jawWidth: 0.1, chin: 0.2, cheek: 0.5, brow: 0.1, browTilt: 0.4, fat: -0.2 } }, outfit: uniform(NAVY) },
  { seed: 855, params: { sex: 0, age: 37, height: 1.84, build: 0.1, muscle: 0.8, skin: 0.42, legRatio: 0.3, face: { jawWidth: 0.4, chin: 0.6, cheek: 0.3, brow: 0.5, browTilt: 0.6, fat: -0.3, noseLen: 0.4 } }, outfit: uniform(COAL) },
];
/** he threw the brake, and he is better than the five: broad, his sleeves wound up to the elbow, a lighter coat */
export const BRAKE: GangRole = { seed: 866, params: { sex: 0, age: 41, height: 1.86, build: 0.6, muscle: 0.95, skin: 0.45, legRatio: 0, face: { jawWidth: 0.8, chin: 0.5, brow: 0.8, browTilt: 0.7, fat: 0, noseWidth: 0.5 } }, outfit: uniform(hex(0x4b4f55), { bracers: null, wraps: hex(0x8a8171) }) };
/** the second man from the pylon, with a red wool band round his right wrist */
export const BAND: GangRole = { ...CREW[4] };
/** first week. His helmet is `lid` below: nobody had one in his size */
export const HO: GangRole = { seed: 877, params: { sex: 0, age: 18, height: 1.68, build: -0.5, muscle: 0.3, skin: 0.36, legRatio: 0.2, headScale: 1.03, face: { jawWidth: -0.4, chin: 0.1, cheek: 0.2, brow: -0.2, browTilt: 0.1, fat: 0.1, eyeSize: 0.4, noseLen: -0.2 } }, outfit: uniform(hex(0x5a626c), { riot: null }) };
export const SERGEANT: GangRole = { seed: 888, params: { sex: 0, age: 49, height: 1.93, build: 0.9, muscle: 0.9, skin: 0.44, legRatio: -0.1, face: { jawWidth: 1, chin: 0.3, brow: 0.8, browTilt: 0.5, fat: 0.5, noseWidth: 0.6 } }, outfit: uniform(NAVY, { riot: { ...PLATE, bare: true }, cap: { col: PITCH, band: BRASS, peak: PITCH }, buttons: BRASS }) };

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
  const { id, m, restPos, restQ } = body.rig, k = m.hk, lid = new THREE.Group(), back = restQ[id.head].clone().invert();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.126 * k, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), SHELL), rim = new THREE.Mesh(new THREE.TorusGeometry(0.129 * k, 0.007 * k, 8, 30), SHELL), rib = new THREE.Mesh(new THREE.TorusGeometry(0.127 * k, 0.006 * k, 6, 20, Math.PI), SHELL);
  shell.scale.set(0.93, 1, 1.1); rim.rotation.x = Math.PI / 2; rim.scale.set(0.95, 1.12, 1); rib.rotation.y = Math.PI / 2; rib.scale.x = 1.1; rim.position.y = -0.008 * k;
  for (const o of [shell, rim, rib]) { o.castShadow = true; lid.add(o); }
  const turn = new THREE.Group(); turn.add(lid); lid.rotation.set(0.1, 0, 0.13);
  turn.position.set(0, m.headY + 0.1 * k, -0.008 * k).sub(restPos[id.head]).applyQuaternion(back); turn.quaternion.copy(back); body.bones[id.head].add(turn);
  return lid;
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
  body.sockets.gripL.add(g); g.userData.level = () => { body.sockets.gripL.getWorldQuaternion(g.quaternion).invert(); };
  return g;
}
/** what hangs on one of these besides his clothes. Once, after `create` */
export function worn(role: unknown, body: Hero): void {
  if (role === HO) lidOn(body);
  if (role === BAND) bandOn(body);
  if (role === HO || role === BAND || role === BRAKE || (CREW as readonly unknown[]).includes(role)) ringOn(body);
}
