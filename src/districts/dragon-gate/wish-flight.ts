// Reusable lanterns on the two balconies below Dragon Gate. Each bank
// charges in sequence from the far end. They climb, circle above the roofs,
// then descend and fold up against their original section of balustrade.
import type { Vec } from '../../core/hook';
import { clamp, Rng, smooth } from '../../core/rng';

const END = 33;
const PER = 12;
const HEIGHTS = [243.17, 238.17] as const;
const X = 1, Z = 114;

export interface Wake {
  readonly at: Vec;
  readonly along: Vec;
  readonly size: number;
}

/** Distance with a quadratic start and finish, and a constant-speed middle. */
function travel(t: number, duration: number, coast: number): number {
  const a = clamp(t, 0, duration);
  const short = Math.min(a, duration - a);
  const d = short < coast ? .5 * short * short / coast : short - .5 * coast;
  return a < duration * .5 ? d / (duration - coast) : 1 - d / (duration - coast);
}

class Wish {
  readonly x0: number;
  readonly z0: number;
  readonly y0: number;
  readonly delay: number;
  readonly size: number;
  readonly top: number;
  readonly climb: number;
  readonly phase: number;
  readonly bank: number;
  x = 0; y = 0; z = 0;
  lean = 0; tilt = 0; spin = 0;
  open = 0; heat = 0;
  private dx = 0; private dz = 0;
  private vx = 0; private vz = 0;

  constructor(i: number, rng: Rng) {
    const bank = this.bank = Math.floor(i / PER) % 3;
    const deck = Math.floor(i / (PER * 3));
    const u = (i % PER) / (PER - 1);
    // Keep the north stair, both of the open landings and the corner
    // posts clear. The folded burner hangs just outside the top rail.
    this.y0 = HEIGHTS[deck]!;
    this.x0 = bank === 0 ? -8.27 : bank === 1 ? -5.39 + 10.78 * u : 8.27;
    this.z0 = bank === 0 ? -3.06 + 8.42 * u : bank === 1 ? 8.27 : 5.4 - 10.76 * u;
    this.size = rng.range(.71, 1.07);
    this.delay = (.36 * bank + u * .29 + rng.range(0, .38)) + .44 * deck;
    this.phase = rng.range(0, 2 * Math.PI);
    this.top = rng.range(265.1, 274.3);
    this.climb = (this.top - this.y0) / rng.range(2.9, 3.79) + .67;
    this.move(END, 0);
  }

  // Displacement is lateral. The low mass sleeve can be carried a metre
  // in a downdraught, then drifts back to the rising column.
  private deflect(x: number, y: number, z: number, radius: number, dt: number): void {
    const dx = this.x - x, dy = this.y - y, dz = this.z - z;
    if (Math.abs(dy) >= radius || Math.abs(dx) >= radius || Math.abs(dz) >= radius) return;
    const reach = radius - Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (reach <= 0) return;
    const force = 36 * dt * reach / Math.max(.16, Math.sqrt(dx * dx + dz * dz));
    this.vx += dx * force;
    this.vz += dz * force;
  }

  move(clock: number, dt: number, visitor?: Vec, wake?: Wake): void {
    const t = clock - this.delay, phase = this.phase;
    const lift = travel(t - .13, this.climb, .81) - travel(t - 14.4, 15.2, 1.7);
    const open = this.open = smooth(0, .44, t) * (1 - smooth(29.47, 30.14, t));
    const loose = smooth(.06, 1.85, t) * (1 - smooth(27.6, 29.58, t));
    this.heat = smooth(-.17, .27, t) * (1 - smooth(29.48, 30.27, t));
    this.y = this.y0 + lift * (this.top - this.y0) + loose * .2 * Math.sin(t * 1.89 + phase);
    // A common eddy turns the two levels, with a small amount of shear
    // at the centre. Broaden near the roof in the unconfined air.
    const wind = .37 * Math.sin(t * .7 + phase);
    const drift = (1.76 + .09 * Math.cos(phase)) * (travel(t, 14.8, 3.65) - travel(t - 15, 14.6, 3.3));
    const space = 1 + loose * (-.52 + .32 * smooth(252, 263, this.y) + .12 * wind);
    const a = drift * Math.PI + loose * .19 * wind;
    const c = Math.cos(a), s = Math.sin(a);
    const x = this.x0 * c + this.z0 * s, z = this.z0 * c - this.x0 * s;
    this.x = X + x * space + this.dx;
    this.z = Z + z * space + this.dz;
    if (visitor) this.deflect(visitor.x, visitor.y + 1, visitor.z, 1.51, dt);
    if (wake) {
      const { at, along } = wake;
      const ahead = clamp((this.x - at.x) * along.x + (this.y - at.y) * along.y + (this.z - at.z) * along.z, -1.67, 1.39);
      this.deflect(at.x + ahead * along.x, at.y + ahead * along.y, at.z + ahead * along.z, .54 + 1.05 * wake.size, dt);
    }
    this.vx -= dt * (this.dx * 17 + this.vx * 5.9);
    this.vz -= dt * (this.dz * 17 + this.vz * 5.9);
    this.dx = clamp(this.dx + this.vx * dt, -1.24, 1.24) * loose;
    this.dz = clamp(this.dz + this.vz * dt, -1.24, 1.24) * loose;
    this.x = X + clamp(x * space + this.dx, -8.29, 8.29);
    this.z = Z + clamp(z * space + this.dz, -8.29, 8.29);
    this.lean = open * (.121 * Math.sin(t * 1.66 + phase) + wind * .21 - .065 * this.vx);
    this.tilt = open * (.131 * Math.cos(t * 2.03 + phase) + .069 * this.vz);
    this.spin = phase + 1.3 * a + loose * wind;
  }

  // The buoyant chambers give sideways at contact. Resolve penetration
  // in the horizontal plane, retaining the offset in the spring.
  part(b: Wish): boolean {
    const dy = this.y - b.y, dx = this.x - b.x, dz = this.z - b.z;
    if (Math.abs(dy) >= 1 || Math.abs(dx) >= .72 || Math.abs(dz) >= .72) return false;
    const reach = .286 * (this.size * this.open + b.size * b.open);
    const gap = reach * reach - .393 * dy * dy;
    const width = dx * dx + dz * dz;
    if (width >= gap || width < .0000001) return false;
    const scale = (Math.sqrt(gap / width) - 1) * .5;
    const qx = scale * dx, qz = scale * dz;
    this.dx += qx; this.dz += qz;
    b.dx -= qx; b.dz -= qz;
    this.x += qx; this.z += qz;
    b.x -= qx; b.z -= qz;
    return true;
  }
}

export class Wishes {
  readonly all: readonly Wish[];
  private time = END;
  get running(): boolean { return this.time < END; }
  get age(): number { return this.time; }
  constructor() {
    const rng = new Rng('the wishes of dragon gate');
    this.all = Array.from({ length: PER * 3 * HEIGHTS.length }, (_, i) => new Wish(i, rng));
  }
  release(): boolean {
    if (this.running) return false;
    this.time = 0;
    return true;
  }
  move(dt: number, visitor?: Vec, wake?: Wake): void {
    if (!this.running || !(dt > 0)) return;
    for (let left = Math.min(dt, END - this.time); left > 0; left -= 1 / 40) {
      const h = Math.min(1 / 40, left);
      this.time = Math.min(END, this.time + h);
      for (const w of this.all) w.move(this.time, h, visitor, wake);
      for (let pass = 0; pass < 2; pass++) {
        let touched = false;
        for (let i = 1; i < this.all.length; i++) {
          const a = this.all[i]!;
          for (let j = 0; j < i; j++) if (a.part(this.all[j]!)) touched = true;
        }
        if (!touched) break;
      }
    }
  }
}
