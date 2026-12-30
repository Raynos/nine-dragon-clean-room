import { Quaternion, Vector3 } from 'three/webgpu';
import { hash2, smooth } from '../core/rng';
import type { Live } from '../crowd/view';
import type { FacePose } from '../hero/anim/face';
import { basis } from '../hero/skeleton';
import type { Doll } from '../town/jobs';

const turn = new Quaternion(), hand = new Vector3(), fingers = new Vector3(), back = new Vector3();
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const digits = [[0, 0, .105], [0, 1, .23], [2, 0, .14], [2, 1, .19]] as const;

/** Per resident and per encounter. A quick exposure can startle someone
 * after the picture, but never earns a pose. Keep their real hands when
 * they're in use and release them back to the usual pose as they tire. */
export class Sitter {
  seen: number;
  heard = -Infinity;
  poll = -Infinity;
  clear = false;
  private readonly eye = { x: 0, y: 0, z: 0 };
  private readonly face: FacePose = {};
  private readonly shy: boolean;
  private readonly greets: boolean;
  private readonly grin: number;
  private readonly side: 'L' | 'R';
  private readonly sideSign: number;
  private readonly wait: number;
  private readonly duration: number;
  private readonly delay: number;
  private across = 0;
  private age = 0;
  private responds = 0;

  constructor(private readonly first: number, seed: number, edge: number, private readonly posed: boolean, child: boolean) {
    this.seen = first;
    const nature = hash2(seed, 563), rhythm = hash2(seed, 564);
    this.shy = nature > (child ? .83 : .72);
    this.greets = nature < (child ? .74 : .44);
    this.grin = hash2(seed, 568);
    this.sideSign = hash2(seed, 565) > .5 ? 1 : -1;
    this.side = this.sideSign > 0 ? 'L' : 'R';
    this.delay = .083 + .111 * rhythm;
    this.wait = posed ? .22 + .46 * rhythm + .33 * edge : this.delay;
    this.duration = posed ? 2.08 + 1.45 * hash2(seed, 566) : .82;
  }

  sit(a: Live, t: number, m: Float64Array, pressed: number): void {
    this.seen = t;
    if (t - pressed < .14 && pressed - this.heard > .58) this.heard = pressed;
    this.age = t - this.first - this.wait;
    const after = t - this.heard - this.delay;
    if (this.age < 0 || (this.age > this.duration && after > .8)) return;
    const first = smooth(0, .21, this.age), k = first * (1 - smooth(this.duration - .29, this.duration, this.age));
    this.responds = after > 0 ? smooth(0, .23, after) * (1 - smooth(.38, .74, after)) : 0;
    const willing = this.posed && !this.shy;
    const f = this.face, blink = smooth(0, .051, after) * (1 - smooth(.073, .155, after));
    f.shut = blink * .88;
    f.browUp = k * (.11 + .35 * Math.exp(-3 * this.age)) + .19 * this.responds;
    f.browUpR = willing ? .12 * k : 0;
    // The brows lead recognition. One corner of the mouth moves first.
    // The cheek then bunches under the eye. Someone happy to wave may
    // show their teeth at first, then hold a quieter smile for the shot.
    const rise = willing ? k * smooth(.09, .39, this.age) : 0;
    const ease = 1 - smooth(.78, 1.83, this.age);
    const open = this.greets ? this.grin * this.grin : 0;
    const cheek = rise * (.26 + .74 * ease);
    const leading = (k - rise) * .052 + rise * .035;
    f.smileL = willing && this.sideSign > 0 ? leading : 0;
    f.smileR = willing && this.sideSign < 0 ? leading : 0;
    f.squint = (this.shy ? .26 : .11) * k + cheek * (.057 + .13 * open) + .07 * this.responds;
    f.smile = willing ? rise * (this.greets ? .46 : .19) + cheek * (.052 + .12 * open) + .14 * this.responds : .035 * k;
    f.press = this.shy ? .28 * k : 0;
    f.jaw = willing ? .044 * k + .18 * open * cheek + .08 * this.responds : .064 * this.responds;
    // Shy people catch the photographer's eye first, then look aside.
    const aside = this.posed && this.shy ? this.sideSign * smooth(.12, .59, this.age) : 0;
    this.eye.x = m[12]! + (a.pos.z - m[14]!) * .62 * aside;
    this.eye.y = m[13]! - .29 * Math.abs(aside);
    this.eye.z = m[14]! - (a.pos.x - m[12]!) * .62 * aside;
    a.gaze = a.look = this.eye;
    if (this.greets && this.posed) {
      // A wave that clears his cheek from the front can hide the
      // entire face when the customer stands further down the counter.
      const x = this.eye.x - a.pos.x, z = this.eye.z - a.pos.z;
      const across = (x * Math.cos(a.facing) - z * Math.sin(a.facing)) / Math.max(.25, Math.hypot(x, z));
      this.across = Math.max(-.72, Math.min(.72, across));
    }
    a.expression = f;
    if (this.posed && this.age < this.duration && (this.greets || this.shy)
      && a.doing === 'stand' && !a.job && !a.holds?.length && Math.hypot(a.vel.x, a.vel.z) < .1
      && (!a.pose || a.pose === 'calls' || a.pose === 'haggles' || a.pose === 'listen')) a.pose = this.pose;
  }

  private readonly pose = (d: Doll): void => {
    const { side, shy, age: t, sideSign: s } = this;
    const { rig, q, wq, wp } = d, { id } = rig, scale = (rig.m.H + rig.m.sole) / 1.7;
    const up = smooth(.01, shy ? .34 : .55, t);
    const wave = shy ? 0 : .25 * Math.sin(10 * (t - .47)) * (1 - smooth(1.12, 1.82, t));
    q[id.spine].multiply(turn.setFromAxisAngle(X, .071 * this.responds - .033 * up));
    q[id.chest].multiply(turn.setFromAxisAngle(Y, s * up * (shy ? .29 : -.083)));
    q[id.head].multiply(turn.setFromAxisAngle(Z, s * up * (shy ? -.14 : .083)));
    q[id['clav' + side]].premultiply(turn.setFromAxisAngle(Z, s * up * .19));
    d.solve();
    const palm = 'hand' + side, fore = 'fore' + side;
    const chin = wp[id.head];
    const x = s * (shy ? .14 - .067 * up : .27 + .097 * wave), z = .276 + .038 * this.responds;
    const a = this.across, c = Math.sqrt(1 - a * a);
    hand.set(chin.x + scale * (x * c + z * a),
      chin.y - scale * (.375 - (shy ? .308 : .366) * up),
      chin.z + scale * (z * c - x * a));
    d.reach('arm' + side, fore, palm, hand, fingers.set(s * .71, -1, -.38));
    fingers.set(s * (shy ? -.33 : .12 + wave), 1, shy ? -.085 : .08);
    const curl = -.26 * s;
    back.set(curl * c - a, .1, -c - curl * a);
    q[id[palm]].copy(wq[id[fore]]).invert().multiply(basis(fingers, back, turn));
    for (const [finger, joint, flex] of digits) {
      const i = rig.finger(side, finger, joint);
      q[i].copy(rig.localQ[i]).multiply(turn.setFromAxisAngle(X, -flex * (shy ? 1.65 : 1 + wave)));
    }
  };
}
