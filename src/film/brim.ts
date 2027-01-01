import { Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../core/rng';
import type { Hero } from '../hero/hero';
import { SWORD } from '../hero/jian';
import { SLICE } from './scenes/c03';

/** The hat rides the head, neither of which stays level with the grip
 * on a rocking car. Remember which thread the point is to pass through
 * while the chip is still part of the hat. Both people have posed by
 * the time we turn her wrist. Keep the blade and the grip rigid. */
export function throughBrim(tao: Hero, zhen: Hero, middle: Vector3) {
  const head = tao.bones[tao.rig.id.head], thread = head.worldToLocal(middle.clone());
  const hand = zhen.bones[zhen.rig.id.handR], grip = zhen.sockets.gripR;
  const length = (SWORD.blade + SWORD.guard) * zhen.body.s;
  const along = new Vector3(), across = new Vector3(), reach = new Vector3(), aim = new Vector3(), wrist = new Vector3();
  const turn = new Quaternion(), base = new Quaternion(), correction = new Quaternion();
  return (t: number) => {
    const n = t - SLICE;
    if (Math.abs(n) >= .048) return;
    grip.updateWorldMatrix(true, false);
    along.setFromMatrixColumn(grip.matrixWorld, 1).normalize();
    across.setFromMatrixColumn(grip.matrixWorld, 2).normalize();
    wrist.setFromMatrixPosition(hand.matrixWorld);
    // The leading bevel sweeps across the rim. Keep moving through
    // impact, including frames drawn on either side of the cut.
    head.localToWorld(aim.copy(thread)).sub(wrist).addScaledVector(across, n * 3);
    aim.y -= .53 * n;
    // Intersect the blade with a sphere centred at the wrist and
    // passing through the thread. Only a rotation is then needed.
    reach.setFromMatrixPosition(grip.matrixWorld).sub(wrist);
    const h = reach.dot(along);
    const d = Math.sqrt(Math.max(0, aim.lengthSq() - reach.lengthSq() + h * h)) - h;
    reach.addScaledVector(along, Math.min(length, d));
    turn.setFromUnitVectors(reach.normalize(), aim.normalize());
    const angle = 2 * Math.acos(Math.min(1, turn.w));
    correction.identity().slerp(turn, (1 - smooth(.007, .048, Math.abs(n))) * Math.min(1, .14 / (angle || 1)));
    hand.parent!.getWorldQuaternion(base);
    hand.quaternion.premultiply(base.clone().invert().multiply(correction).multiply(base));
    hand.updateMatrixWorld(true);
  };
}
