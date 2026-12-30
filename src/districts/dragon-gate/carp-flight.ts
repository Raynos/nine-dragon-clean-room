// The paper aerostats turn in the square's light well. A single closed
// route keeps the whole display in motion when seen from a lower gallery.
// Distances in metres along the centreline, +z towards a fish's nose.
import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { clamp, smooth } from '../../core/rng';

export const SCHOOL = 9, LAP = 20.4;
const TAU = 2 * Math.PI;
const nodes = [
  [-2.86, 252.25, 109.76], [-5.37, 253.42, 110.3], [-5.94, 254.04, 113.25],
  [-4.89, 254.51, 116.4], [-2.19, 255.31, 118.65], [1.47, 256.04, 119.18],
  [4.88, 255.88, 118.02], [6.28, 253.97, 115.81], [5.32, 250.36, 113.67],
  [4.26, 247.33, 114.48], [2.36, 245.07, 116.62], [-.14, 244.26, 117.03],
  [-2.42, 243.97, 115.46], [-2.42, 244.18, 112.48], [-.58, 245.22, 110.49],
  [2.14, 246.56, 110.12], [3.04, 248.82, 109.6], [.93, 250.87, 109.29],
];
const curve = new CatmullRomCurve3(nodes.map(([x, y, z]) => new Vector3(x, y, z)), true, 'centripetal');
const N = 720, LONG = curve.getLength(), loop = curve.getSpacedPoints(N);
const SIZE = [1, .39, .26, .34, .4, .22, .31, .37, .27];
const BEHIND = [0, 5.46, 8.18, 10.8, 14.43, 17.71, 20.4, 23.35, 26.46];

function position(s: number, out: Vector3) {
  const k = (s / LONG - Math.floor(s / LONG)) * N;
  const i = Math.floor(k) % N;
  out.copy(loop[i]!).lerp(loop[i + 1]!, k - Math.floor(k));
}

export class Rig {
  readonly at = new Vector3();
  readonly along = new Vector3();
  readonly side = new Vector3();
  readonly up = new Vector3();
  readonly size: number;
  readonly lag: number;
  sway = 0;
  bow = 0;
  beat = 0;
  rise = 0;
  speed = 0;
  constructor(readonly index: number) {
    this.size = SIZE[index]!;
    this.lag = BEHIND[index]!;
  }
}

export class Flight {
  private wake = Infinity;
  private out = Infinity;
  private until = 0;
  private readonly fish = Array.from({ length: SCHOOL }, (_, i) => new Rig(i));
  private readonly fore = new Vector3();
  private readonly aft = new Vector3();
  private readonly bend = new Vector3();
  constructor(private time = 0) { this.pose(time); }
  rig(index: number): Rig { return this.fish[index]!; }
  /** As the updraft opens for a rider the pilots clear the west side.
   * The lower circuit continues and the whole school stays in time. */
  scatter(): void { this.wake = 0; }
  /** The deep current runs up the east of the well. The school folds
   * its circuit along the sheltered gallery during the burst. A late
   * opening stirs it again while the rider comes back through. */
  part(): void {
    if (this.out >= this.until + 3.4) { this.out = 0; this.until = 5.53; }
    else this.until = Math.max(this.until, this.out + 3.97);
  }

  private alongGallery(r: Rig, k: number): void {
    const a = r.at;
    a.x -= (3.59 + .31 * smooth(246, 254, a.y) + .58 * a.x) * k;
    // The tangent of the narrower loop. Keep the tail in the turn
    // before adding the bank and independent movement of the fins.
    const b = r.along;
    b.x *= 1 - .58 * k;
    b.normalize();
    r.side.set(b.z, 0, -b.x).normalize();
    r.up.crossVectors(b, r.side);
  }
  private yieldToRider(r: Rig): void {
    const a = r.at;
    const t = this.wake - .024 * (a.x + 6);
    const near = smooth(249.7, 254.5, a.y) * (1 - smooth(2, 8, a.x)) * smooth(108, 114, a.z);
    const wave = near * smooth(0, 1.38, t) * (1 - smooth(1.81, 3.83, t));
    a.x += 3.45 * wave;
    a.y -= 4.63 * wave;
    a.z -= 2.62 * wave;
    const pitch = near * (-.46 * smooth(0, .61, t) * (1 - smooth(.69, 1.4, t))
      + .33 * smooth(1.8, 2.67, t) * (1 - smooth(2.8, 3.83, t)));
    r.along.multiplyScalar(Math.cos(pitch)).addScaledVector(r.up, Math.sin(pitch));
    r.up.crossVectors(r.along, r.side);
  }

  /** Sample the chord and curvature of the route over the length of each
   * body. The head and tail cut inside a turn, out of phase with the fins. */
  pose(t: number): void {
    const p = TAU * t / LAP;
    const distance = LONG * (t / LAP + .012 * Math.sin(2 * p));
    const lee = smooth(0, 2.42, this.out) * (1 - smooth(this.until, this.until + 3.4, this.out));
    for (const r of this.fish) {
      const n = r.index, k = n * 8.411;
      const s = distance - r.lag, d = .83 + r.size * 1.42;
      position(s, r.at); position(s + d, this.fore); position(s - d, this.aft);
      r.along.subVectors(this.fore, this.aft).normalize();
      this.bend.addVectors(this.fore, this.aft).multiplyScalar(.5).sub(r.at);
      r.side.set(r.along.z, 0, -r.along.x).normalize();
      r.up.crossVectors(r.along, r.side);
      const curveX = clamp(this.bend.dot(r.side) * r.size / (d * d), -.13, .13);
      r.bow = clamp(this.bend.dot(r.up) * r.size / (d * d), -.11, .11);
      if (n) {
        // Keep the formation in the frame of the well. An offset from
        // each nose whips the outer fish around when a dive goes vertical.
        const spread = (n % 2 ? 1 : -1) * (.97 + .43 * Math.sin(3 * p + k));
        r.at.x += spread * Math.cos(2 * p + k * .11);
        r.at.z += spread * Math.sin(2 * p + k * .11);
        r.at.y += .64 * Math.cos(4 * p + k);
      }
      r.at.y += .089 * Math.sin(5 * p + k) + r.rise;
      if (this.wake < 4.2) this.yieldToRider(r);
      if (lee > 0) this.alongGallery(r, lee);
      const bank = -curveX * 1.98 + .07 * Math.sin(3 * p + k);
      r.side.multiplyScalar(Math.cos(bank)).addScaledVector(r.up, Math.sin(bank));
      r.up.crossVectors(r.along, r.side);
      r.sway = curveX;
      r.beat = (n ? 16 + n % 5 : 10) * p + k + .44 * Math.sin(2 * p) + r.rise * 2.24;
    }
  }

  /** A leaper crossing the well disturbs the display. The smaller ones
   * dodge faster. Integrate a damped suspension in bounded substeps. */
  move(dt: number, hero?: Vec): void {
    if (!(dt > 0)) return;
    this.wake += dt;
    this.out += dt;
    for (const r of this.fish) {
      const d = hero ? Math.hypot(hero.x - r.at.x, hero.y + 1 - r.at.y, hero.z - r.at.z) : Infinity;
      const target = clamp((2.65 + .7 * r.size - d) * .89, 0, 1.42);
      const k = 7.8 - 2.1 * r.size;
      for (let left = Math.min(dt, .5); left > 0; left -= 1 / 90) {
        const h = Math.min(left, 1 / 90);
        r.speed += (k * k * (target - r.rise) - 1.47 * k * r.speed) * h;
        r.rise += r.speed * h;
      }
    }
    this.time = (this.time + dt) % LAP;
    this.pose(this.time);
  }
}
