// The two banks across the gorge. All distances are in city metres.
// Each void was checked from the gallery and from the air over the well.
import { Rng, smooth } from '../../core/rng';
import type { Vec } from '../../core/hook';

export const G = 9.81;
export type SkyCall = 'charge' | 'break' | 'embers';
type Hear = (cue: SkyCall, at: Vec) => void;
type Tint = readonly [number, number, number];
const GOLD: Tint = [1, .52, .155], CINNABAR: Tint = [1, .029, .049],
  SILVER: Tint = [.73, .83, 1], JADE: Tint = [.13, 1, .68];

/** Integrated velocity under linear drag. The light ash has a terminal
 * velocity G / drag, heavier points carry farther. */
export function fall(t: number, drag: number): number {
  return (1 - Math.exp(-drag * t)) / drag;
}

function star(rand: Rng, n: number, count: number, room: number, tint: Tint) {
  const halo = n < Math.floor(.67 * count), willow = tint === GOLD;
  // A loose Fibonacci sphere; inner sparks form a shorter second bloom.
  const u = (n + .5) / count;
  const h = halo ? 1 - 2 * u / .67 : rand.range(-1, 1);
  const rim = Math.sqrt(Math.max(0, 1 - h * h));
  const a = n * 2.39996323 + rand.range(-.154, .154);
  const drag = rand.range(1.28, 1.67);
  const start = rand.range(0, .066) + (halo ? 0 : rand.range(.04, .24));
  const power = rand.range(.64, 1.45);
  const speed = room * (halo ? rand.range(1.0, 1.31) : rand.range(.39, .95));
  const vx = Math.cos(a) * rim * speed;
  const vy = (h * .92 + .09) * speed;
  const vz = Math.sin(a) * rim * speed;
  const phase = rand.range(0, 62);
  const width = rand.range(.053, .095) * (halo ? 1 : .87);
  const trail = (willow ? .69 : .37) * rand.range(.71, 1.35) * (halo ? 1 : .33);
  let life = rand.range(1.35, 2.57) * (halo ? 1 : .6) * (willow ? 1 : .89);
  // Limit the burn in the lower hemisphere above the rooftops. Keep
  // the shape natural by quenching the light, never flattening the arc.
  while (life > .1) {
    const dt = fall(life, drag), w = life - dt;
    if (Math.hypot(vx * dt + w * .81, vy * dt - w * G / drag, vz * dt) < room - .35) break;
    life -= .08;
  }
  const colour = halo ? tint : rand.chance(.58) ? SILVER : GOLD;
  const flare = colour === CINNABAR || colour === JADE;
  return { vx, vy, vz, start, power, phase, drag, width, trail, life, colour, flare };
}

/** Position relative to the burst. A grain breaks loose at "at" with
 * the star's momentum and a slight sideways kick. It has less mass per
 * unit area, so the air catches it sooner. Integrate both legs exactly
 * so a skipped frame or a slow phone can't displace it. */
export function split(point: Vec, a: ReturnType<typeof star>, at: number, age: number): void {
  const d = fall(at, a.drag), w = at - d, speed = 1 - d * a.drag;
  const k = 6.5, grain = fall(age, k);
  const bearing = a.phase + at * 37;
  point.x = a.vx * d + .81 * (w + age) + ((a.vx - .81) * speed + 1.13 * Math.cos(bearing)) * grain;
  point.y = a.vy * d - G / a.drag * w + (a.vy * speed - G * d) * grain - G / k * (age - grain);
  point.z = a.vz * d + (a.vz * speed + 1.13 * Math.sin(bearing)) * grain;
}

export class Flower {
  private plume = false;
  private heard = false;
  private crackle = false;
  readonly stars: readonly ReturnType<typeof star>[];
  readonly foot: Vec;
  age = Infinity;
  power = 0;
  constructor(
    readonly x: number, readonly y: number, readonly z: number,
    readonly room: number, readonly tint: Tint, readonly delay: number,
    readonly flight: number, phone: boolean,
  ) {
    const n = (phone ? 82 : 142) + (tint === GOLD ? 27 : 0);
    const rand = new Rng(x * 891 + z);
    this.stars = Array.from({ length: n }, (_, i) => star(rand, i, n, room, tint));
    this.foot = { x, y: y - room * .89, z: z + 2 };
  }
  get live(): boolean { return this.age < 5; }

  start(): void {
    this.age = -this.delay;
    this.plume = this.heard = this.crackle = false;
    this.power = 0;
  }
  update(dt: number, eye: Vec, hear?: Hear): void {
    if (!this.live) return;
    const t = this.age += dt;
    if (t < -this.flight) return;
    const time = (p: Vec) => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) / 343;
    if (!this.plume && t + this.flight >= time(this.foot)) {
      this.plume = true;
      hear?.('charge', this.foot);
    }
    if (t < 0) return;
    this.power = (.78 * Math.exp(-18 * t) + .22 * Math.exp(-1.53 * t)) * (1 - smooth(1.6, 2.33, t));
    if (!this.heard && t >= time(this)) {
      this.heard = true;
      hear?.('break', this);
    }
    if (!this.crackle && this.tint === GOLD && t - .42 >= time(this)) {
      this.crackle = true;
      hear?.('embers', this);
    }
  }
}

export class FireSky {
  readonly shells: Flower[];
  constructor(phone: boolean) {
    // The second arc begins as the courier clears the roof a second time.
    this.shells = [
      new Flower(13, 269, 70, 17, GOLD, .91, .89, phone),
      new Flower(-17, 275, 73, 19, CINNABAR, 1.68, 1.12, phone),
      new Flower(-38, 278, 94, 15, GOLD, 2.52, 1.05, phone),
      new Flower(-2, 272, 67, 19, JADE, .44, .44, phone),
      new Flower(-32, 272, 82, 13, SILVER, 1.03, .8, phone),
      new Flower(-50, 275, 112, 19, GOLD, 1.68, 1.13, phone),
    ];
  }
  get live(): boolean { return this.shells.some(b => b.live); }
  salute(bank: 'rise' | 'return'): void {
    const i = bank === 'rise' ? 0 : 3;
    for (let j = i; j < i + 3; j++) this.shells[j]!.start();
  }
  advance(dt: number, eye: Vec, hear?: Hear): void {
    if (dt > 0) for (const b of this.shells) b.update(dt, eye, hear);
  }
  clear(): void {
    for (const b of this.shells) { b.age = Infinity; b.power = 0; }
  }
}
