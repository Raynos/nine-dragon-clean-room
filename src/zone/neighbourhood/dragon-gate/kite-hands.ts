// Show where the wing will go. The awning is well beyond arm's reach.
// The first hand rises with the silk, the second waits for the other wing.
// A little bow to the courier, then both hands open as the sky lights up.
import { Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../../../core/rng';
import type { FacePose } from '../../../hero/anim/face';
import { basis } from '../../../hero/skeleton';
import type { Doll } from '../../../town/jobs';
import type { Silk } from './silk';

const beat = (t: number, a: number, b: number, c: number, d: number): number =>
  smooth(a, b, t) * (1 - smooth(c, d, t));
const left = new Vector3(), right = new Vector3(), wrist = new Vector3(), elbow = new Vector3();
const fingers = new Vector3(), back = new Vector3(), toward = new Vector3();
const q = new Quaternion(), footL = new Quaternion(), footR = new Quaternion();
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const sides = ['L', 'R'] as const;
const folds = [[0, 0, .08], [0, 1, .16], [2, 0, .22], [2, 1, .53]] as const;

/** Shift towards the counter while the hands are down. Keep both sandals planted. */
function rock(d: Doll, across: number, dip: number): void {
  const { rig: { id }, wp, wq } = d;
  left.copy(wp[id.footL]); right.copy(wp[id.footR]);
  footL.copy(wq[id.footL]); footR.copy(wq[id.footR]);
  d.hips.x += across; d.hips.y -= .012 + .019 * dip; d.hips.z += .031 * dip;
  d.solve();
  for (const side of sides) {
    const l = side === 'L', thigh = 'thigh' + side, shin = 'shin' + side, foot = 'foot' + side;
    d.reach(thigh, shin, foot, l ? left : right, toward.set(l ? .09 : -.09, 0, 1));
    d.q[id[foot]].copy(wq[id[shin]]).invert().multiply(l ? footL : footR);
  }
}

function present(d: Doll, side: 'L' | 'R', lift: number, open: number, tuck: number, sky: number): void {
  const s = side === 'L' ? 1 : -1, { rig, wp, wq } = d, { id } = rig;
  const scale = (rig.m.H + rig.m.sole) / 1.7, high = lift + sky;
  const arm = 'arm' + side, fore = 'fore' + side, hand = 'hand' + side;
  wrist.set(s * (.183 + .078 * lift - .092 * tuck + .17 * sky),
    1.095 + .521 * lift + .131 * tuck + .677 * sky,
    .287 + .131 * lift - .057 * tuck + .061 * Math.sin(lift * Math.PI)).multiplyScalar(scale);
  d.reach(arm, fore, hand, wrist, elbow.set(s * (.59 + .28 * tuck), -1, -.34));
  toward.copy(wp[id[hand]]).sub(wp[id[fore]]).normalize();
  fingers.set(s * (-.36 - .51 * tuck + .66 * sky), .22 + .42 * tuck + .85 * sky, 1 - .94 * tuck - .81 * sky);
  fingers.normalize().lerp(toward, .45);
  back.set(s * (.64 - .38 * open), -.55 - .45 * open + .78 * tuck, .39 + .73 * tuck - .84 * sky);
  d.q[id[hand]].copy(wq[id[fore]]).invert().multiply(basis(fingers, back, q));
  for (const [f, k, flex] of folds) {
    const bone = rig.finger(side, f, k);
    d.q[bone].copy(rig.localQ[bone]).multiply(q.setFromAxisAngle(X, -flex * (1.34 - .96 * open + .58 * tuck)));
  }
}

export class KiteHands {
  readonly face: FacePose = {};
  private time = 0;
  constructor(private readonly silk: Silk, private readonly both: boolean) { this.at(0); }

  at(t: number): void {
    this.time = t;
    const take = beat(t, .15, .56, .79, 1.23), smile = beat(t, .62, 1.25, 1.86, 2.72);
    const sky = this.both ? smooth(1.98, 2.48, t) : 0;
    const joy = sky * (.61 + .39 * Math.sin(t * 5.1));
    const f = this.face;
    f.smile = .17 + .51 * smile + .26 * sky;
    f.smileR = .16 * take; f.squint = .29 * smile;
    f.browUp = .37 * take + .36 * joy;
    f.wideEyes = .17 * take + .21 * sky;
    f.jaw = .035 + .12 * take + .18 * smile + .25 * joy;
  }

  readonly pose = (d: Doll): void => {
    const t = this.time, lead = this.silk === 'red' ? 'L' : 'R', s = lead === 'L' ? 1 : -1;
    const take = beat(t, 0, .22, .31, .64), lift = beat(t, .25, .71, .91, 1.39);
    const bow = beat(t, 1.14, 1.47, 1.53, 1.86), sky = this.both ? smooth(1.98, 2.47, t) : 0;
    const { id } = d.rig;
    rock(d, s * (.035 * lift - .024 * bow), take + bow);
    d.q[id.spine].multiply(q.setFromAxisAngle(X, .123 * take + .152 * bow - .091 * lift - .11 * sky));
    d.q[id.chest].multiply(q.setFromAxisAngle(Y, s * (.094 * take - .14 * lift)));
    d.q[id.chest].multiply(q.setFromAxisAngle(Z, s * (.053 * lift - .04 * bow)));
    d.q[id.head].premultiply(q.setFromAxisAngle(X, .091 * bow - .113 * sky));
    for (const side of sides) {
      const u = side === lead ? t : t - .14;
      const rise = side === lead ? lift : this.both ? beat(u, .25, .71, .91, 1.39) : 0;
      const tuck = side !== lead && !this.both ? beat(t, .26, .68, 1.68, 2.39) : beat(u, .96, 1.37, 1.56, 2.23);
      const cheers = this.both ? smooth(1.98, 2.45, u) * (.85 + .12 * Math.sin((u - 2.22) * 9)) : 0;
      const open = Math.max(cheers, side === lead || this.both ? beat(u, .37, .72, .99, 1.39) : 0);
      d.q[id['clav' + side]].premultiply(q.setFromAxisAngle(Z, (side === 'L' ? 1 : -1) * (.18 * rise + .28 * cheers)));
      d.solve();
      present(d, side, rise, open, tuck, cheers);
    }
  };
}
