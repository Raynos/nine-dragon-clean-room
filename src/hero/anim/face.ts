// The acting face. A FacePose is what a scene or the speech track asks for;
// Face eases toward it and adds what a living face does unasked: blinks, small
// darts of the eyes, a swallow now and then. It ends as morph weights and
// angles for the jaw, eyes and lids.
import { MORPHS, type MorphName } from '../head';
import { clamp, type Rng } from '../rng';

/** Every channel is 0..1 and optional; what is left out relaxes to rest. */
export interface FacePose {
  /** Mouth, as speech drives it: jaw drop, corners out (EE), lips rounded (OO), lips pushed out and open (SH, O). */
  jaw?: number; wide?: number; round?: number; funnel?: number;
  /** Upper lip lifted, lower lip dropped, lips pressed shut (M, B, P), lower lip to the teeth (F, V). */
  upper?: number; lower?: number; press?: number; fv?: number;
  /** Feeling: both corners up or down; one-sided smiles; brows up, down (anger), inner ends up (worry); narrowed eyes; puffed cheeks. */
  smile?: number; smileL?: number; smileR?: number; frown?: number;
  browUp?: number; browUpL?: number; browUpR?: number; browDown?: number; browSad?: number;
  squint?: number; puff?: number;
  /** Lids: held shut by this much; opened wider than rest by this much. */
  shut?: number; wideEyes?: number;
}
export const FACE_KEYS = ['jaw', 'wide', 'round', 'funnel', 'upper', 'lower', 'press', 'fv', 'smile', 'smileL', 'smileR', 'frown',
  'browUp', 'browUpL', 'browUpR', 'browDown', 'browSad', 'squint', 'puff', 'shut', 'wideEyes'] as const;
type Key = typeof FACE_KEYS[number];
const FAST: Partial<Record<Key, number>> = { jaw: 26, wide: 22, round: 22, funnel: 22, upper: 24, lower: 24, press: 34, fv: 30, shut: 30 };
const M = (n: MorphName) => MORPHS.indexOf(n);
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

export class Face {
  /** Morph weights, in MORPHS order. */
  readonly weights = new Float32Array(MORPHS.length);
  /** Radians: jaw drop; eye turn (left positive) and tip (down positive); upper-lid closing. */
  jaw = 0; eyeYaw = 0; eyePitch = 0; lid = 0;
  /** Inverse horizontal focus distance, projected across the eyes. The
   * fitted head has its own eye spacing and shares this same target. */
  focus = 0;
  readonly cur: Record<Key, number> = Object.fromEntries(FACE_KEYS.map((k) => [k, 0])) as Record<Key, number>;
  private t = 0; private blinkT: number; private blinkLen = 0.168; private dbl = false; private glanceAfter = .75;
  private dartT = 0.5; private dartX = 0; private dartY = 0; private swallowT: number; private gy = 0; private gp = 0;

  constructor(private r: Rng, private lidClose = 0.8) { this.blinkT = 1 + r() * 3; this.swallowT = 8 + r() * 14; }

  /**
   * @param pose   what the face should do, or null for rest
   * @param talk   0..1 loudness for a face with no speech track: the jaw flaps to it
   * @param gazeYaw, gazePitch  where the eyes should point, from the head, radians
   */
  update(dt: number, pose: FacePose | null, talk: number, gazeYaw: number, gazePitch: number) {
    this.t += dt;
    const c = this.cur, w = this.weights;
    for (const k of FACE_KEYS) c[k] = damp(c[k], clamp(pose?.[k] ?? 0, 0, 1), FAST[k] ?? 9, dt);
    // no track: the mouth still makes shapes, not one flap
    const tk = clamp(talk, 0, 1), wob = Math.sin(this.t * 7.3) + 0.5 * Math.sin(this.t * 12.1);
    const jaw = clamp(c.jaw + tk * 0.75, 0, 1), wide = clamp(c.wide + tk * 0.35 * Math.max(0, wob), 0, 1), round = clamp(c.round + tk * 0.4 * Math.max(0, -wob), 0, 1);

    // A short glance can bring a blink forward if one is due. Reserve
    // an unscheduled blink for a much wider turn. Otherwise looking at
    // a prop and back can close the eyes at both ends of a single gesture.
    const jump2 = (gazeYaw - this.gy) ** 2 + (gazePitch - this.gp) ** 2;
    this.gy = gazeYaw; this.gp = gazePitch;
    this.dartT -= dt;
    if (this.dartT < 0) { this.dartT = 0.35 + this.r() * 1.6; this.dartX = (this.r() - 0.5) * 0.07; this.dartY = (this.r() - 0.5) * 0.04; }
    this.eyeYaw = damp(this.eyeYaw, clamp(gazeYaw + this.dartX, -0.5, 0.5), 38, dt);
    this.eyePitch = damp(this.eyePitch, clamp(gazePitch + this.dartY, -0.42, 0.45), 38, dt);
    this.blinkT -= dt;
    if (this.t > this.glanceAfter && this.blinkT > .25 &&
      (jump2 > .82 ** 2 || (jump2 > .35 ** 2 && this.blinkT < .85))) this.blinkT = .02;
    if (this.blinkT < -this.blinkLen) {
      this.glanceAfter = this.t + .95;
      this.dbl = !this.dbl && this.r() < 0.18;
      this.blinkT = this.dbl ? 0.12 : 1.4 + this.r() * 4.2;
      this.blinkLen = 0.151 + this.r() * 0.051;
    }
    // A short downward stroke, a moment of contact and a slower release.
    // Keep a closed sample even on the phone's thirty-frame animation.
    const phase = clamp(-this.blinkT / this.blinkLen, 0, 1);
    const blink = Math.sin(Math.PI * 0.5 * Math.min(1, phase / 0.36, (1 - phase) / 0.49));
    const shut = Math.max(blink, c.shut, 0.3 * c.squint);
    // at rest the upper lid sits on the iris, not clear of it
    this.lid = this.lidClose * Math.max(shut, 0.192 * (1 - c.wideEyes)) + (1 - shut) * Math.max(-0.2, this.eyePitch) * 0.65 - 0.1 * c.wideEyes * (1 - shut) + 0.05 * c.browDown;

    this.swallowT -= dt;
    if (this.swallowT < -0.6) this.swallowT = 9 + this.r() * 16;
    const swallow = this.swallowT < 0 && tk < 0.05 && jaw < 0.05 ? Math.sin((-this.swallowT / 0.6) * Math.PI) : 0;

    this.jaw = jaw * 0.24 * (1 - 0.6 * c.press) + 0.012 * swallow;
    w[M('wide')] = wide; w[M('pucker')] = round; w[M('funnel')] = c.funnel;
    w[M('upperUp')] = clamp(c.upper + 0.25 * jaw * (1 - round), 0, 1); w[M('lowerDown')] = clamp(c.lower + 0.3 * jaw, 0, 1);
    w[M('press')] = clamp(c.press + 0.5 * swallow, 0, 1); w[M('fv')] = c.fv;
    w[M('smileL')] = clamp(c.smile + c.smileL, 0, 1); w[M('smileR')] = clamp(c.smile + c.smileR, 0, 1);
    w[M('frownL')] = w[M('frownR')] = clamp(c.frown + 0.3 * c.browSad, 0, 1);
    const lift = 0.12 * blink * 0 + 0.2 * c.wideEyes;
    w[M('browUpL')] = clamp(c.browUp + c.browUpL + lift, 0, 1); w[M('browUpR')] = clamp(c.browUp + c.browUpR + lift, 0, 1);
    w[M('browDownL')] = w[M('browDownR')] = c.browDown;
    w[M('browInnerUp')] = c.browSad;
    // (a smile narrows the eyes, but not to slits: with the eyes turned hard to one side, the far one then read as shut)
    const sm = (v: number) => 0.3 * Math.min(1, v);
    w[M('squintL')] = clamp(c.squint + sm(c.smile + c.smileL) + 0.5 * blink, 0, 1); w[M('squintR')] = clamp(c.squint + sm(c.smile + c.smileR) + 0.5 * blink, 0, 1);
    w[M('cheekPuff')] = c.puff; w[M('swallow')] = swallow;
  }
}
