// First reflections are short enough to join the direct sound. Group them
// by time of flight, before the diffuse tail from the shared impulse response.
// Keep delays fixed and crossfade adjacent taps. Sliding a live delay line
// bends the pitch of a voice when a camera rounds a corner.
import type { Vec3 } from './types';

export type SoundRay = (x: number, y: number, z: number, dx: number, dy: number, dz: number, length: number) =>
  { t: number; nx: number; ny: number; nz: number } | null;

export const SPEED = 343;
const sides = [
  [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0],
  [.7071, 0, .7071], [.7071, 0, -.7071], [-.7071, 0, .7071], [-.7071, 0, -.7071],
  [0, .8, .6], [0, .8, -.6],
] as const;
const saturate = (x: number) => Math.max(0, Math.min(1, x));
type Tap = { delay: number; gain: number; pan: number };

export class AcrossAir {
  readonly taps: Tap[];
  /** Multiplier on the existing district tail. */
  diffuse = 1;
  private readonly n: number;

  constructor(private readonly phone: boolean) {
    this.taps = (phone ? [7, 20, 48] : [5, 10.5, 20, 35, 54, 83])
      .map((ms) => ({ delay: ms / 1000, gain: 0, pan: 0 }));
    this.n = phone ? 5 : sides.length;
  }

  /** Amortised room estimate at the listener. Floor reflections would be
   *  near-constant at standing height and are in the foot recordings already. */
  measure(ray: SoundRay, ear: Vec3, right: Vec3): void {
    for (const tap of this.taps) tap.gain = tap.pan = 0;
    let enclosure = 0;
    const add = (tap: Tap, level: number, pan: number) => {
      tap.gain += level;
      tap.pan += pan * level;
    };
    for (let i = 0; i < this.n; i++) {
      const [dx, dy, dz] = sides[i]!;
      const hit = ray(ear.x, ear.y, ear.z, dx, dy, dz, 17);
      if (!hit || hit.t < .08) continue;
      const angle = saturate(-dx * hit.nx - dy * hit.ny - dz * hit.nz);
      const delay = 2 * hit.t / SPEED;
      const pan = (dx * right.x + dz * right.z) * .83;
      const amp = (.55 + angle * .45) / (1 + .16 * hit.t);
      enclosure += amp;
      const gain = amp * (this.phone ? .076 : .041) * (1 - saturate((hit.t - 13) * .25));
      let j = 0;
      while (j < this.taps.length - 1 && delay > this.taps[j]!.delay) j++;
      const high = this.taps[j]!;
      if (!j) add(high, gain, pan);
      else {
        const low = this.taps[j - 1]!;
        const upper = saturate((delay - low.delay) / (high.delay - low.delay));
        add(low, gain * (1 - upper), pan);
        add(high, gain * upper, pan);
      }
    }
    for (const tap of this.taps) {
      if (tap.gain > 0) tap.pan /= tap.gain;
      tap.gain = Math.min(.16, tap.gain);
    }
    this.diffuse = .42 + Math.min(.83, 1.14 * enclosure / this.n);
  }

  /** Direct path and one less obstructed path above a railing. Keep a
   *  margin at each end so a weapon or a boot touching a wall can be heard. */
  blocked(ray: SoundRay, a: Vec3, b: Vec3): number {
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
    const d = Math.sqrt(x * x + y * y + z * z);
    if (d < .85 || d > 55 || !Number.isFinite(d)) return 0;
    const u = x / d, v = y / d, w = z / d;
    const hidden = (h: number) => {
      const hit = ray(a.x + u * .085, a.y + v * .085 + h, a.z + w * .085, u, v, w, d - .44);
      return hit && hit.t > .01;
    };
    return !hidden(0) ? 0 : hidden(.43) ? 1 : .38;
  }
}

export class RoomTone {
  private readonly sends: { tap: Tap; pan?: AudioParam; gain: AudioParam }[];

  constructor(ctx: AudioContext, world: AudioNode, words: AudioNode, to: AudioNode, space: AcrossAir) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 5300;
    filter.Q.value = .54;
    world.connect(filter);
    const speech = ctx.createGain();
    speech.gain.value = .47;
    words.connect(speech);
    speech.connect(filter);
    this.sends = space.taps.map((tap) => {
      const delay = ctx.createDelay(.1);
      delay.delayTime.value = tap.delay;
      filter.connect(delay);
      const out = ctx.createGain();
      out.gain.value = 0;
      delay.connect(out);
      const stereo = ctx.createStereoPanner?.();
      if (stereo) { out.connect(stereo); stereo.connect(to); }
      else out.connect(to);
      return { tap, pan: stereo?.pan, gain: out.gain };
    });
  }
  set(now: number): void {
    for (const { tap, gain, pan } of this.sends) {
      gain.setTargetAtTime(tap.gain, now, .056);
      pan?.setTargetAtTime(tap.pan, now, .066);
    }
  }
  silence(now: number): void {
    for (const { gain } of this.sends) gain.setTargetAtTime(0, now, .045);
  }
}
