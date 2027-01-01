import { Quaternion, Vector3 } from 'three/webgpu';
import { basis } from '../skeleton';
import { seatedGrip, SWORD } from '../jian';
import { lerp, ss } from '../rng';
import type { Pose, Solver } from './pose';

// His scabbard is on the right. Catch the wooden crook on the other
// side of the sash, with the tip trailing behind the boot.
export const SASH = {
  transfer: .138, folded: .424, hooked: .984, free: 1.235, grip: .093,
  hilt: .56, lift: .602, clear: .927,
  palm: new Vector3(.267, .086, -.036),
  hang: basis(new Vector3(.125, -.731, -.671), new Vector3(-1, -.16, 0)),
};
const upright = basis(new Vector3(.03,1,.058), new Vector3(-.37,0,1));
const out = basis(new Vector3(.493,.165,-.91), new Vector3(-.8,.49,-.32));
const axis = new Vector3(), edge = new Vector3(), at = new Vector3(), belt = new Vector3();
const rotation = new Quaternion(), finish = new Quaternion();
export interface Scabbard { pos?: Vector3; q: Quaternion }

/** The left fist already holds the handle just above the crook. Keep
 * it there while the right hand lets go. Carry the folded canopy clear
 * of the hat, then roll the wrist to hook it over the sash. */
export function stow(p: Pose, q: Pose, S: Solver, hip: number, chest: number, s: number, t: number, sword?: Scabbard): void {
  // Start turning while the hands are high and spread the drop over
  // the full sweep. The ferrule is nearly a metre out from his palm.
  const push = ss(.035,.315,t), lower = ss(.274,.745,t);
  const tuck = ss(.65,SASH.hooked,t), release = ss(SASH.hooked,SASH.free,t);
  const letGo = ss(.18,.62,t), around = ss(.216,.8,t);
  p.shrugL = lerp(.3,p.shrugL,lower);
  p.shrugR = lerp(.3,p.shrugR,letGo);
  if (sword) {
    // Make room between the rising sleeve and the brim.
    const lean = ss(.581,.822,t)*(1-ss(.931,1.155,t));
    p.spine.z -= .148*lean;
    p.neck.z -= .03*lean;
  }
  S.trunk(p);
  q.copy(p);
  // The handle goes forward past the hat before either wrist drops.
  S.fromChest((-.028 + .235*push + .223*lower)*s, (.599-.046*push-.587*lower)*s, (.238+.226*push-.202*lower)*s, at);
  belt.copy(SASH.palm).multiplyScalar(s).applyQuaternion(S.wq[hip]).add(S.wp[hip]);
  at.lerp(belt,tuck);
  rotation.copy(upright).slerp(out,around).premultiply(S.wq[chest]);
  finish.copy(S.wq[hip]).multiply(SASH.hang);
  rotation.slerp(finish,tuck);
  axis.set(0,1,0).applyQuaternion(rotation);
  edge.set(0,0,1).applyQuaternion(rotation);
  S.hold(q,'L',at,axis,edge);
  q.handL.pole.set(.8,-.2-.45*lower,.3-.92*lower);
  const letFall = ss(.941,1.047,t);
  S.crook.L = 1-letFall;
  q.handL.curl = 1 - .67*letFall;
  q.handL.thumb = 1;
  p.handL.lerp(q.handL,1-release);
  if (letGo < 1) {
    S.dirFromChest(edge.set(.3,0,1));
    S.hold(q,'R',at.addScaledVector(axis,SASH.grip*s),axis,edge);
    // Unwrap and come around the outside of the other fist. The
    // elbow leads back to clear the brim as the palm descends.
    const away = ss(SASH.transfer,.28,t), open = ss(.142,.231,t);
    q.handR.pos.addScaledVector(S.dirFromChest(edge.set(-.325,.008,.057)),s*away);
    q.handR.pole.set(-.8,.23-.43*ss(.235,.436,t),.3-.55*ss(.142,.256,t));
    S.crook.R = 1-open;
    q.handR.curl = 1 - .65*open;
    q.handR.thumb = .9 - .5*open;
    p.handR.lerp(q.handR,1-letGo);
  }
  if (sword?.pos && t > .384) {
    // Take the hilt before breaking it loose. Keep the edge in the
    // slot all the way out, then roll the point forward into guard.
    const take = ss(.384,SASH.hilt,t), lift = ss(SASH.lift,SASH.clear,t);
    inSheath(q,S,hip,s,sword.pos,sword.q,lift);
    p.handR.lerp(q.handR,take*(1-ss(SASH.clear,SASH.free,t)));
  }
}

/** Seat the guard on the scabbard mouth, or draw the blade along
 * that same axis. A lift of one clears the slot by eighteen mm. */
export function inSheath(q: Pose, S: Solver, hip:number, s:number, pos:Vector3, turn:Quaternion, lift:number):void{
  rotation.copy(S.wq[hip]).multiply(turn);
  axis.set(0,1,0).applyQuaternion(rotation);
  edge.set(0,0,-1).applyQuaternion(rotation);
  at.copy(pos).applyQuaternion(S.wq[hip]).add(S.wp[hip]);
  at.addScaledVector(axis,seatedGrip(s) - (SWORD.blade*s + .018)*lift);
  S.hold(q,'R',at,axis,edge);
  q.handR.pole.set(-1,-.47,-.65);
  q.handR.thumb = .93;
  q.handR.curl = 1;
}
