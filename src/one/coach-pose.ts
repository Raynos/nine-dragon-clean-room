// As the cable picks up, the foot stays put and the shoulders follow a little later.
import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { clamp, hash2, smooth } from '../core/rng';
import type { Bend } from '../crowd/poses';
import { basis } from '../hero/skeleton';
import type { Doll } from '../town/jobs';

const wave = (t: number, a: number, b: number, c: number, d: number): number =>
  smooth(a, b, t) * (1 - smooth(c, d, t));
const tilt = new Euler(), twist = new Quaternion(), palm = new Quaternion();
const wrist = new Vector3(), fingers = new Vector3(), elbow = new Vector3();
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const arm = new Quaternion(), forearm = new Quaternion(), knuckle = new Quaternion();
const cup = [[0, 0, .22], [0, 1, .2], [2, 0, .14], [2, 1, .53]] as const;
// Curl the index and middle fingers back over the far edge. The thumb
// swings under the near edge before bending, so its tip clears the coat.
const pinch = [[0, 0, .188], [0, 1, .27], [2, 0, .464], [2, 1, 2.72]] as const;

/** Aim the centre of the palm. The landmarks are on the loose part of
 * the shoulder strap and on the button placket, measured on the two
 * coats in their rest pose. Both follow the chest here. */
function reach(d: Doll, i: number, k: number, lift: number): void {
  if (k <= 0) return;
  const { rig, q, wp, wq } = d, { id } = rig;
  const chest = id.chest, hand = id.handR;
  if (i === 6) {
    wrist.set(-.034 - .0497 * lift, 1.2745 + .0622 * lift, .1568 - .0274 * lift);
    fingers.set(.427, .861, .276);
  } else if (i === 7) {
    wrist.set(-.01, 1.232, .203);
    fingers.set(.81, .52, -.1);
  } else {
    // She raises her hand below the perch as she looks up, palm out.
    wrist.set(-.114, 1.413, .186);
    fingers.set(.15, .88, -.08);
  }
  wrist.sub(rig.restPos[chest]).applyQuaternion(wq[chest]).add(wp[chest]);
  basis(fingers, Z, palm);
  if (i === 6 || !i) palm.multiply(twist.setFromAxisAngle(Y, i ? -.104 : -2.79));
  palm.premultiply(wq[chest]);
  // The free hand sweeps out around the coat as it comes up from the
  // side. Bending directly across the body takes it through the cloth.
  wrist.addScaledVector(fingers.copy(Y).applyQuaternion(palm), -.36 * rig.m.hand);
  wrist.lerp(wp[hand], 1 - k);
  wrist.z += k * (1 - k) * (i === 7 ? .73 : .38);
  const weight = smooth(0, .39, k);
  arm.copy(q[id.armR]); forearm.copy(q[id.foreR]); knuckle.copy(q[hand]);
  d.reach('armR', 'foreR', 'handR', wrist, elbow.set(-.67, -1, -.26));
  q[hand].copy(wq[id.foreR]).invert().multiply(palm).slerp(knuckle, 1 - k);
  q[id.armR].slerp(arm, 1 - weight); q[id.foreR].slerp(forearm, 1 - weight);
  for (const [finger, joint, curl] of i === 6 ? pinch : cup) {
    const at = rig.finger('R', finger, joint);
    knuckle.copy(rig.localQ[at]);
    if (i === 6 && !finger && !joint) knuckle.multiply(twist.setFromAxisAngle(Z, -.744));
    q[at].slerp(knuckle.multiply(twist.setFromAxisAngle(X, -curl * (i === 6 ? 1 : .67))), k);
  }
}

export class Bracing {
  private swing = 0;
  private officer = -1;
  private hold = 0;
  private smile = -1;
  private wait = 0;
  private shift = 0;
  constructor(private readonly hear?: (p: 6 | 7, id: 'cabin-shift' | 'cabin-strap' | 'cabin-lapel') => void) {}
  tick(dt: number, angle: number, officer: number | null, reply: number | null, waiting: number | null = null): void {
    // The cage gives the direction of the apparent vertical inside the
    // car. Filter the fast swing out. A cut releases the gesture gently.
    this.swing += (clamp(angle, -.16, .16) - this.swing) * (1 - Math.exp(-9 * dt));
    // If Tao takes his time to answer, the porter eases his pack
    // higher. A quick answer cancels the gesture before it starts.
    if (waiting !== null) {
      this.shift = .45 * wave(waiting, 5.21, 5.95, 6.18, 7.52);
      if (this.wait < 5.32 && waiting >= 5.32 && waiting < 5.57) this.hear?.(6, 'cabin-shift');
    } else this.shift *= Math.exp(-7 * dt);
    this.wait = waiting ?? 0;
    if (officer !== null) {
      // Once per gesture, while the strap slides and just as the
      // shopkeeper closes her fingers on her coat. Ignore jumps.
      if (this.officer < .49 && officer >= .49 && officer < .74) this.hear?.(6, 'cabin-strap');
      if (this.officer < 1.64 && officer >= 1.64 && officer < 1.89) this.hear?.(7, 'cabin-lapel');
      this.officer = officer; this.hold = 1;
    }
    else this.hold = Math.max(0, this.hold - dt / .34);
    this.smile = reply ?? (this.smile < 0 ? -1 : this.smile + dt);
  }

  pose(i: number, person: { facing: number }): Bend {
    const support = (i < 6 || i > 14 ? .17 : .35) + hash2(i, 45) * .15;
    const late = .19 + .42 * hash2(i, 98);
    return d => {
      const t = this.officer, held = smooth(0, 1, this.hold);
      const check = held * wave(t - late, 0, .21, .29, .82);
      const lift = i === 6 ? Math.max(this.shift, held * wave(t, .38, .87, 2.08, 3.61)) : 0;
      const hand = i === 7 ? held * wave(t, 1.31, 1.84, 2.84, 3.59)
        : i === 0 ? held * wave(t, .51, .9, 1.13, 1.72) : 0;
      const chuckle = i === 6 || i === 7 ? wave(this.smile - (i === 6 ? .56 : 1), 0, .17, .21, .53) : 0;
      const back = support * this.swing;
      if (Math.abs(back) > .0001 || check || lift || hand || chuckle) {
        const pitch = -back * Math.cos(person.facing) - .061 * check + .038 * chuckle - .043 * lift;
        const roll = -back * Math.sin(person.facing) + .043 * lift - .037 * hand;
        twist.setFromEuler(tilt.set(pitch, .053 * hand - .032 * lift, roll));
        const { chest, neck } = d.rig.id;
        d.q[chest].multiply(twist);
        d.q[neck].premultiply(twist.invert());
        if (i === 6 || hand) d.solve();
      }
      if (i === 6 || hand) reach(d, i, i === 6 ? 1 : hand, lift);
    };
  }
}
