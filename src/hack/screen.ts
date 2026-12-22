// Where a machine is in the picture (row P17). The box offers what he can see on the screen before what he cannot, and when
// all there is lies outside the picture, a mark at its edge says where.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';

export const SCREEN = {
  /** seen up to here (1: the edge itself), and how much further out the one he has now may go */
  seen: 1, slack: 0.02,
  /** the mark keeps this far in, across and up */
  wide: 0.84, high: 0.76,
} as const;

const v = new THREE.Vector3(), q = new THREE.Quaternion();
/** across and up in the picture, -1 to 1 inside it; `ahead` is negative behind the camera */
export function inPicture(eye: THREE.Camera, at: Vec): { x: number; y: number; ahead: number } {
  v.set(at.x, at.y, at.z).sub(eye.position).applyQuaternion(q.copy(eye.quaternion).invert());
  const p = eye.projectionMatrix.elements, ahead = -v.z, far = Math.max(Math.abs(ahead), 1e-3);
  return { x: (p[0] * v.x) / far, y: (p[5] * v.y) / far, ahead };
}
export function onScreen(eye: THREE.Camera, at: Vec, slack = 0): boolean {
  const s = inPicture(eye, at), most = SCREEN.seen + slack;
  return s.ahead > 0.1 && Math.abs(s.x) < most && Math.abs(s.y) < most;
}
/** null: it is in the picture. Else where the mark goes, on the line from the middle of the picture to the machine */
export function atEdge(eye: THREE.Camera, at: Vec): { x: number; y: number } | null {
  if (onScreen(eye, at, SCREEN.slack)) return null;
  const s = inPicture(eye, at), k = Math.max(Math.abs(s.x) / SCREEN.wide, Math.abs(s.y) / SCREEN.high);
  return k < 1e-6 ? { x: 0, y: -SCREEN.high } : { x: s.x / k, y: s.y / k };
}
