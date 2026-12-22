// Her point goes up before every blow, whatever the blow is: her forearm and wrist lift the blade out of any clip's wind-up,
// hold it there, and let the clip have it back in time to strike (zhen.ts says when, look.tip).
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Hero } from '../../hero/hero';

/** she lets it down into the stroke over the last of the wind-up (s) */
export const LETS = 0.16;
/** how much of the lift there is with so long left (s) */
export const lifted = (tip: number, left: number): number => { const k = Math.max(0, Math.min(1, left / LETS)), t = Math.max(0, Math.min(1, tip)); return t * t * (3 - 2 * t) * k * k * (3 - 2 * k); };

const cur = new Vector3(), want = new Vector3(), all = new Quaternion(), part = new Quaternion(), over = new Quaternion(), under = new Quaternion(), NONE = new Quaternion();
/** call it after hero.update. `k`: 0 the clip's own, 1 straight up and a little toward him. One matrix chain to the hand, twice */
export function raise(hero: Hero, k: number): void {
  if (k <= 0) return;
  const { bones, rig, sockets, group } = hero;
  // the elbow takes half of it and the wrist the rest
  for (const [name, share] of [['foreR', 0.5], ['handR', 1]] as const) {
    const bone = bones[rig.id[name]];
    sockets.gripR.updateWorldMatrix(true, false);
    cur.set(0, 1, 0).applyQuaternion(sockets.gripR.getWorldQuaternion(all)).normalize();
    want.set(Math.sin(group.rotation.y) * 0.32, 0.95, Math.cos(group.rotation.y) * 0.32).normalize();
    part.copy(NONE).slerp(all.setFromUnitVectors(cur, want), k * share);
    bone.parent!.getWorldQuaternion(over); under.copy(over).invert();
    bone.quaternion.premultiply(over).premultiply(part).premultiply(under);
  }
  sockets.gripR.updateWorldMatrix(true, false);
}
