// The two banks across the gorge. All distances are in city metres.
// Each void was checked from the gallery and from the air over the well.
import type { Silk } from '../../zone/neighbourhood/dragon-gate/silk';
import { Rng, smooth } from '../../core/rng';
import type { Vec } from '../../core/hook';

export const G = 9.81;
export type SkyCall = 'charge' | 'break' | 'embers';
export type Hear = (cue: SkyCall, at: Vec, silk?: Silk) => void;
type Tint = readonly [number, number, number];
const GOLD: Tint = [1, .52, .155], CINNABAR: Tint = [1, .029, .049],
  SILVER: Tint = [.73, .83, 1], JADE: Tint = [.13, 1, .68];

/** Integrated velocity under linear drag. The light ash has a terminal
 * velocity G / drag, heavier points carry farther. */
export function fall(t: number, drag: number): number {
  return (1 - Math.exp(-drag * t)) / drag;
}

function star(rand: Rng, n: number, count: number, room: number, tint: Tint) {
  const halo = n < Math.floor(.67 * count), willow = tint === GOLD, silver = tint === SILVER;
  // A loose Fibonacci sphere; inner sparks form a shorter second bloom.
  const u = (n + .5) / count;
  const h = halo ? 1 - 2 * u / .67 : rand.range(-1, 1);
  const rim = Math.sqrt(Math.max(0, 1 - h * h));
  const a = n * 2.39996323 + rand.range(-.154, .154);
  const drag = rand.range(1.28, 1.67);
  const start = rand.range(0, .066) + (halo ? 0 : rand.range(.04, .24));
  const power = rand.range(.64, 1.45);
  // Leave a dark gap between the amber pistil and the silver streaks.
  const speed = room * (halo ? rand.range(1.0, 1.31) : silver ? rand.range(.48, .68) : rand.range(.39, .95));
  const vx = Math.cos(a) * rim * speed;
  const vy = (h * .92 + .09) * speed;
  const vz = Math.sin(a) * rim * speed;
  const phase = rand.range(0, 62);
  const width = rand.range(.053, .095) * (silver && halo ? .74 : halo ? 1 : .87);
  const trail = (willow ? .69 : silver ? .64 : .37) * rand.range(.71, 1.35) * (halo ? 1 : .33);
  let life = rand.range(1.35, 2.57) * (halo ? 1 : .6) * (willow ? 1 : .89);
  // Limit the burn in the lower hemisphere above the rooftops. Keep
  // the shape natural by quenching the light, never flattening the arc.
  while (life > .1) {
    const dt = fall(life, drag), w = life - dt;
    if (Math.hypot(vx * dt + w * .81, vy * dt - w * G / drag, vz * dt) < room - .35) break;
    life -= .08;
  }
  const colour = halo ? tint : !silver && rand.chance(.58) ? SILVER : GOLD;
  const flare = colour === CINNABAR || colour === JADE;
  const fade = .49 + .17 * Math.sin(phase);
  return { vx, vy, vz, start, power, phase, drag, width, trail, life, colour, flare, fade };
}

/** Seconds since this star lit. The slower burners keep their light
 * through the turn while the smaller flecks already begin to die. */
export function heatAt(a: ReturnType<typeof star>, seconds: number): number {
  if (seconds <= 0 || seconds >= a.life) return 0;
  return a.power * smooth(0, .032, seconds) * (1 - smooth(a.fade, 1, seconds / a.life));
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

// A shell carries the outline in the directions of its stars. It is
// only a swallow from one side of the square. From a passing balcony
// the same flight foreshortens, breaks up and falls like any other.
const contour = [
  [0,.48],[.068,.43],[.092,.32],[.244,.44],[.51,.51],[.77,.53],
  [.92,.57],[1,.64],[.91,.49],[.67,.26],[.46,.18],[.25,.143],
  [.34,.065],[.175,.059],[.093,-.26],[.31,-.85],[0,-.52],
] as const;
const seam = [0];
for (let i = 1; i < contour.length; i++) {
  const a = contour[i-1]!, b = contour[i]!;
  seam.push(seam[i-1]! + Math.hypot(a[0]-b[0],a[1]-b[1]));
}

function swallow(shell: Flower, tint: Tint, eye: Vec, tilt: number, pair: boolean) {
  const a = eye.x-shell.x, b = eye.y-shell.y, c = eye.z-shell.z;
  const flat = Math.hypot(a,c), length = Math.hypot(a,b,c);
  const x = a/flat, z = c/flat, dy = b/length, dy0 = flat/length;
  const roll = Math.cos(tilt), bank = Math.sin(tilt);
  // In the paired display, carry some upward motion through the
  // break. Lighter points decelerate sooner so that the longer burning
  // leading red fork can fall without passing through a roof.
  const lead = pair && tint === CINNABAR;
  const dragMean = pair ? lead ? 2.02 : 2.18 : 1.405;
  const speed = shell.room * (pair ? lead ? 1.48 : 1.50 : 1.29);
  const lift = pair ? lead ? 4.01 : 4.28 : 0;
  const rand = new Rng(shell.x*22+234), count = shell.round.length;
  return shell.round.map((s,i) => {
    // Measure along the entire edge, keeping both wing tips and the
    // two points of the fork equally visible in the shorter phone set.
    const side = i%2 ? 1 : -1;
    const along = seam[seam.length-1]!*(Math.floor(i/2)+rand.range(.26,.74))/Math.ceil(count/2);
    let j = 1;
    while (along > seam[j]!) j++;
    const k = (along-seam[j-1]!)/(seam[j]!-seam[j-1]!);
    const left = contour[j-1]!, right = contour[j]!;
    const u = side*(left[0]+(right[0]-left[0])*k) + rand.range(-.012,.012);
    const v = left[1]+(right[1]-left[1])*k + rand.range(-.014,.014);
    const drag = dragMean + rand.range(-.075,.075);
    const xx = (u*roll-v*bank)*speed, yy = (u*bank+v*roll)*speed;
    const depth = (Math.sin(u*4.7)*.042+rand.range(-.033,.033))*speed;
    const vx = xx*z + x*(depth*dy0-yy*dy);
    const vz = -xx*x + z*(depth*dy0-yy*dy);
    const vy = yy*dy0 + depth*dy + lift;
    let life = pair ? rand.range(-.11,.11) + (lead ? 2.11 : 1.62) : rand.range(1.15,1.68);
    while (life > .39) {
      const d = fall(life,drag), w = life-d;
      if (Math.hypot(vx*d + w*.81, vy*d - G/drag*w, vz*d) < shell.room-.5) break;
      life -= .038;
    }
    const trim = j === 15 || j <= 2 || i % 19 === 0;
    const colour = trim ? GOLD : tint;
    return { ...s, vx, vy, vz, life, drag, colour, flare: !trim, fade: pair ? rand.range(.64,.82) : rand.range(.51,.74),
      width: rand.range(.054,.08) * (pair && count < 120 ? 1.16 : 1), power: rand.range(.86,1.42),
      start: rand.range(.029,.071), trail: rand.range(.025,.083) };
  });
}

export class Flower {
  private plume = false;
  private heard = false;
  private crackle = false;
  readonly round: readonly ReturnType<typeof star>[];
  stars: readonly ReturnType<typeof star>[];
  tint: Tint;
  readonly foot: Vec;
  age = Infinity;
  power = 0;
  radius = 0;
  constructor(
    readonly x: number, readonly y: number, readonly z: number,
    readonly room: number, private readonly usual: Tint, readonly delay: number,
    readonly flight: number, phone: boolean,
  ) {
    const tint = this.tint = usual;
    const n = (phone ? 82 : 142) + (tint === GOLD ? 27 : 0);
    const rand = new Rng(x * 891 + z);
    this.stars = this.round = Array.from({ length: n }, (_, i) => star(rand, i, n, room, tint));
    this.foot = { x, y: y - room * .89, z: z + 2 };
  }
  get patterned(): boolean { return this.stars !== this.round; }
  get live(): boolean { return this.age < 5; }

  pattern(silk: Silk, eye: Vec, tilt: number, pair = false): void {
    if (this.age >= 0) return;
    this.tint = silk === 'red' ? CINNABAR : JADE;
    this.stars = swallow(this, this.tint, eye, tilt, pair);
  }
  start(delay = this.delay): void {
    this.stars = this.round;
    this.tint = this.usual;
    this.age = -delay;
    this.plume = this.heard = this.crackle = false;
    this.power = this.radius = 0;
  }
  update(dt: number, eye: Vec, hear?: Hear, gentle = false): void {
    if (!this.live) return;
    const t = this.age += dt;
    if (t < -this.flight) return;
    const time = (p: Vec) => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) / 343;
    if (!this.plume && t + this.flight >= time(this.foot)) {
      this.plume = true;
      hear?.('charge', this.foot);
    }
    if (t < 0) return;
    // The burst is brief. Its stars go on lighting smoke, rain and masonry.
    // Mean over the bank so the phone has the same light with fewer points.
    let burning = 0;
    for (const a of this.stars) burning += heatAt(a, t - a.start);
    const flash = t < .7 ? .91 * Math.exp(-18 * t) + .09 * Math.exp(-7.2 * t) : 0;
    this.power = gentle
      ? .056 * smooth(0, .41, t) * burning / this.stars.length
      : Math.min(1, flash + .35 * burning / this.stars.length);
    // A pattern has thin, short-burning points. It deposits much less
    // light into the intervening air than a bank of trailing flowers.
    if (this.patterned) this.power *= .25 + .23*Math.exp(-9*t);
    // The white points are smaller than the orange long-burning stars.
    // Account for their smaller radiating area when lighting the bank.
    if (this.tint === SILVER) this.power *= .24 + .16 * Math.exp(-21 * t);
    this.radius = this.room * fall(t, 1.48);
    if (!this.heard && t >= time(this)) {
      this.heard = true;
      // An ordinary red or green flower still has the round report.
      // Only the thin, short-lived patterns have the lighter crackle.
      const silk = this.patterned ? (this.tint === JADE ? 'jade' : 'red') : undefined;
      hear?.('break', this, silk);
    }
    if (!this.crackle && this.tint === GOLD && t - .42 >= time(this)) {
      this.crackle = true;
      hear?.('embers', this);
    }
  }
}

export class FireSky {
  readonly shells: Flower[];
  /** All possible sources for the precomputed shadow map. The silver
   * shell uses a different roof when it follows the two swallows. */
  readonly sites: readonly Flower[];
  gentle = false;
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
    this.sites = [...this.shells, new Flower(-48, 281, 106, 13, SILVER, 5.17, .68, phone)];
  }
  private silver(site: 4 | 6): void {
    const old = this.shells[4]!;
    old.age = Infinity;
    old.power = old.radius = 0;
    this.shells[4] = this.sites[site]!;
  }
  get live(): boolean { return this.shells.some(b => b.live); }
  salute(bank: 'rise' | 'return'): void {
    if (bank === 'return') this.silver(4);
    const i = bank === 'rise' ? 0 : 3;
    for (let j = i; j < i + 3; j++) this.shells[j]!.start();
  }
  caught(silk: Silk): void {
    this.shells[1]!.pattern(silk,{ x: 4, y: 264, z: 112 },silk === 'red' ? .25 : -.32);
  }
  both(): void {
    const roof = { x: -10, y: 273, z: 114 };
    const red = this.shells[2]!, jade = this.shells[5]!;
    red.start(3.24); red.pattern('red',roof,.35,true);
    jade.start(3.89); jade.pattern('jade',roof,-.41,true);
    this.silver(6);
    this.shells[4]!.start();
  }
  advance(dt: number, eye: Vec, hear?: Hear): void {
    if (dt > 0) for (const b of this.shells) b.update(dt, eye, hear, this.gentle);
  }
  clear(): void {
    for (const b of this.shells) { b.age = Infinity; b.power = b.radius = 0; }
  }
}
