// A hand on something that stands in the world: however he stands and turns, his palm lies on it. Done on the drawn bones, after the body has moved
// (the clips know nothing of the thing): the arm bends the way it was bent, and the fist turns until the thing runs through it.
import { Matrix4, Quaternion, Vector3, type Bone } from 'three';
import type { Hero } from '../../hero/hero';

const A = new Vector3(), B = new Vector3(), G = new Vector3(), T = new Vector3(), U = new Vector3(), P = new Vector3(), Q = new Vector3(), E = new Vector3(), AT = new Vector3(), RUN = new Vector3(), M = new Matrix4(), D = new Quaternion(), W = new Quaternion(), O = new Quaternion();
/** turns a bone in the world by D */
function turns(b: Bone): void { b.parent!.getWorldQuaternion(O); b.getWorldQuaternion(W).premultiply(D); b.quaternion.copy(O.invert().multiply(W)); b.updateWorldMatrix(false, true); }
/** `at`: where his palm comes; `along`: which way the thing runs there. `w`: how much of the way his hand has gone to it, 0 to 1.
 *  Gives back how far his palm is from it then (m): 0, or what the arm is too short by */
export function grips(body: Pick<Hero, 'bones' | 'rig' | 'sockets'>, side: 'L' | 'R', at: Vector3, along: Vector3, w = 1): number {
  const { id } = body.rig, arm = body.bones[id[`arm${side}`]]!, fore = body.bones[id[`fore${side}`]]!, hand = body.bones[id[`hand${side}`]]!, grip = body.sockets[`grip${side}`];
  arm.updateWorldMatrix(true, true); grip.updateWorldMatrix(true, false); if (w <= 0) return 0;
  const goes = AT.setFromMatrixPosition(grip.matrixWorld).lerp(at, w), runs = RUN.setFromMatrixColumn(grip.matrixWorld, 1).normalize(); runs.lerp(T.copy(along).multiplyScalar(runs.dot(along) < 0 ? -1 : 1), w).normalize();
  // (the fist's turn moves the palm, and the arm's reach turns the fist: twice, and both are right)
  for (let i = 0; i < 3; i++) {
    M.copy(grip.matrixWorld); U.setFromMatrixColumn(M, 1).normalize(); D.setFromUnitVectors(U, runs); turns(hand);
    A.setFromMatrixPosition(arm.matrixWorld); B.setFromMatrixPosition(fore.matrixWorld); G.setFromMatrixPosition(grip.matrixWorld);
    const a = A.distanceTo(B), b = B.distanceTo(G), to = T.subVectors(goes, A), d = Math.min(Math.max(to.length(), Math.abs(a - b) + 0.01), (a + b) * 0.998); to.normalize();
    // the elbow stays on the side it is on
    P.subVectors(B, A); P.addScaledVector(to, -P.dot(to)); if (P.lengthSq() < 1e-6) P.set(0, -1, 0).addScaledVector(to, to.y); P.normalize();
    const c = (a * a + d * d - b * b) / (2 * a * d); E.copy(A).addScaledVector(to, a * c).addScaledVector(P, a * Math.sqrt(Math.max(0, 1 - c * c)));
    const goal = Q.copy(A).addScaledVector(to, d); D.setFromUnitVectors(U.subVectors(B, A).normalize(), P.subVectors(E, A).normalize()); turns(arm);
    B.setFromMatrixPosition(fore.matrixWorld); G.setFromMatrixPosition(grip.matrixWorld); D.setFromUnitVectors(U.subVectors(G, B).normalize(), P.subVectors(goal, B).normalize()); turns(fore);
  }
  return G.setFromMatrixPosition(grip.matrixWorld).distanceTo(goes);
}
