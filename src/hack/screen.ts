// Where a machine is in the picture (row P17). The box offers what he can see on the screen before what he cannot, and when
// all there is lies outside the picture, a mark at its edge says where.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';

export const SCREEN = {
  /** seen up to here (1: the edge itself), and how much further out the one he has now may go */
  seen: 1, slack: 0.02,
  /** the mark is drawn so far before the eye (m), and its arrow reaches so far from its middle (m) */
  off: 7, tip: 0.56,
  /** its middle goes no higher than this and no lower: over it are the goal and the buttons, on a phone on its side too, and under it the prompt and both thumbs */
  high: 0.54, low: 0.1,
} as const;

const v = new THREE.Vector3(), q = new THREE.Quaternion();
/** across and up in the picture, -1 to 1 inside it; `ahead` is negative behind the camera */
export function inPicture(eye: THREE.Camera, at: Vec): { x: number; y: number; ahead: number } {
  v.set(at.x, at.y, at.z).sub(eye.position).applyQuaternion(q.copy(eye.quaternion).invert());
  const p = eye.projectionMatrix.elements, ahead = -v.z, far = Math.max(Math.abs(ahead), 1e-3);
  return { x: (p[0] * v.x) / far, y: (p[5] * v.y) / far, ahead };
}
/** how far across its middle may go: the arrow has to fit in beside it, and an upright phone is narrow */
export const mostAcross = (eye: THREE.Camera): number => 0.97 - (SCREEN.tip * eye.projectionMatrix.elements[0]) / SCREEN.off;
export function onScreen(eye: THREE.Camera, at: Vec, slack = 0): boolean {
  const s = inPicture(eye, at), most = SCREEN.seen + slack;
  return s.ahead > 0.1 && Math.abs(s.x) < most && Math.abs(s.y) < most;
}
/** null: it is in the picture. Else where the mark goes, on the line from the middle of the picture to the machine, and
 *  which way the machine is from there (`dx`, `dy`: in the same measure, any length) */
export function atEdge(eye: THREE.Camera, at: Vec): { x: number; y: number; dx: number; dy: number } | null {
  if (onScreen(eye, at, SCREEN.slack)) return null;
  const s = inPicture(eye, at), most = mostAcross(eye), k = Math.max(Math.abs(s.x) / most, Math.abs(s.y) / SCREEN.high, 1e-6);
  let x = s.x / k, y = s.y / k;
  if (y < SCREEN.low) { x = s.x < 0 ? -most : most; y = SCREEN.low; } // (at the side, then, and not across himself)
  const far = s.ahead > 0 ? 1 : 1e3; // (behind the eye there is only a direction)
  return { x, y, dx: s.x * far - x, dy: s.y * far - y };
}
