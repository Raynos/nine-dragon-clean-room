// The three of The Wall, wherever they are: in the flat and at the stall (upstairs.ts), and after it behind her yellow door and at the long tables
// (../../station-road-north/her-yellow-door.ts, ../../first-station/the-wall-below.ts). And how his back is, after fourteen years in a metre.
import * as THREE from 'three/webgpu';
import type { Outfit, RGB } from '../../../../hero/garments';
import type { Role } from '../../../../zone/stories/story';
import type { Standing } from '../../../standing';

const SHIRT: RGB = [0.3, 0.28, 0.23], INK: RGB = [0.03, 0.03, 0.036];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: [0.02, 0.017, 0.015], top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
export const ROLES: Readonly<Record<string, Role>> = {
  leung: { seed: 9204, params: { sex: 0, age: 52, height: 1.93, build: 0.55, muscle: 0.5, skin: 0.31, headScale: 1.02, face: { jawWidth: 0.4, cheek: -0.25, brow: 0.35, noseLen: 0.2, eyeSize: -0.15, fat: -0.1 } }, outfit: wears(SHIRT, 0.35, 1.2, { col: [0.13, 0.125, 0.12], style: 'short' }) },
  'mrs-leung': { seed: 9223, params: { sex: 1, age: 48, height: 1.56, build: 0.05, muscle: 0, skin: 0.36, headScale: 1.03, face: { cheek: 0.25, jawWidth: -0.1, brow: 0.1, lips: -0.25, fat: 0 } }, outfit: wears([0.13, 0.17, 0.16], 0.5, 1.25, { col: [0.035, 0.032, 0.032], style: 'bun' }, { apron: { col: [0.34, 0.31, 0.25], edge: [0.2, 0.18, 0.14] } }) },
  'old-ming': { seed: 9241, params: { sex: 0, age: 70, height: 1.6, build: 0.2, muscle: 0.1, skin: 0.45, headScale: 1.05, face: { cheek: 0.3, brow: 0.35, noseLen: 0.25, fat: 0.1, eyeSize: 0.05 } }, outfit: wears([0.36, 0.34, 0.29], 0.42, 1.1, { col: [0.34, 0.33, 0.32], style: 'short' }, { apron: { col: [0.05, 0.075, 0.13], edge: [0.03, 0.05, 0.09] } }) },
};

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion();
/** that bone points this way in the city now, as far as `k` of it */
export function aims(s: Standing, bone: string, child: string, x: number, y: number, z: number, k: number): void {
  const { bones, rig: { id } } = s.body, a = bones[id[bone]!]!, b = bones[id[child]!]!; a.updateWorldMatrix(true, true); a.getWorldPosition(A); b.getWorldPosition(B); B.sub(A).normalize(); C.set(x, y, z).normalize(); R.identity().slerp(Q.setFromUnitVectors(B, C), k);
  a.getWorldQuaternion(Q).premultiply(R); a.parent!.getWorldQuaternion(R).invert(); a.quaternion.copy(R.multiply(Q)); a.updateMatrixWorld(true);
}
const SIDE = new THREE.Vector3(1, 0, 0), BENDS = [['spine', 0.34], ['chest', 0.3], ['neck', -0.25]] as const;
/** he can't stand up straight: once a picture, after his body has been placed */
export function stoops(s: Standing, k = 1): void { const { bones, rig: { id } } = s.body; for (const [bone, by] of BENDS) { const b = bones[id[bone]!]; if (!b) continue; b.quaternion.multiply(Q.setFromAxisAngle(SIDE, by * k)); b.updateMatrixWorld(true); } }
