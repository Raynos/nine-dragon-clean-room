// Tao after the fall (M1): his right leg hurts, and one hand is on his side. How it looks is hero/anim/loads.ts's 'limp'; how fast he is, `Carrier.limp`.
//
//   limps(game.him);     from now on, whoever draws him: not in a blow, a block or in the air. A second call does nothing
//
// And while he lies on his back with the sword in his hand, it lies on the floor beside him: his arm rests there, but his fist holds a handle upright.
import * as THREE from 'three/webgpu';
import { clamp } from '../core/rng';
import type { Hero } from '../hero/hero';

const lame = new WeakSet<Hero>(), LENGTH = 0.8;
const own = new THREE.Quaternion(), up = new THREE.Quaternion(), flat = new THREE.Quaternion(), at = new THREE.Vector3(), way = new THREE.Vector3(), x = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4();
/** `k`: 1 flat on the floor, 0 as his fist has it */
function lays(him: Hero, floor: number, k: number): void {
  const g = him.sockets.gripR, { parent } = g; if (!parent) return;
  g.updateWorldMatrix(true, false); at.setFromMatrixPosition(g.matrixWorld); g.getWorldQuaternion(own); parent.getWorldQuaternion(up).invert();
  // out from him over the floor, its point down on it, and its flat side up
  way.set(at.x - him.group.position.x, 0, at.z - him.group.position.z).normalize(); way.y = -clamp((at.y - floor - 0.015) / LENGTH, 0, 0.6); way.normalize();
  x.set(0, 1, 0).addScaledVector(way, -way.y).normalize(); z.crossVectors(x, way); flat.setFromRotationMatrix(m.makeBasis(x, way, z));
  g.quaternion.copy(up).multiply(own.slerp(flat, k)); g.updateMatrixWorld(true);
}
export function limps(him: Hero): void {
  if (lame.has(him)) return; lame.add(him); const update = him.update.bind(him), rest = him.sockets.gripR.quaternion.clone();
  him.update = (dt, st) => {
    if (st) st.load = st.mode === 'move' && !st.clip && !st.action && !st.blow ? { how: 'limp', heavy: 1, tired: 0.45 } : null;
    him.sockets.gripR.quaternion.copy(rest); update(dt, st);
    const d = st?.mode === 'down' && st.armed && st.down?.way === 'back' ? st.down : null; if (d) lays(him, st!.pos.y, 1 - clamp((d.t - (d.up ?? Infinity)) / 0.35, 0, 1));
  };
}
