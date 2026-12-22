// Air that can go bad, and the flame that says so before he feels it (row K14). Rules only, no renderer:
// flame.ts draws the lamp, and tests/drains reads it as a player would.
//
//   const air = new Air(DRAINS.air), lamp = new Lamp(), breath = new Breath();
//   each tick:   const now = air.at(point);  lamp.tick(dt, now);  breath.tick(dt, now.bad);
//
// What the flame says, in the order he meets it:
//   it leans       a draught comes out of the tunnel that has air in it, and blows the flame back from there
//   it shrinks     the air is getting worse. Nothing has happened to him yet: this is the time to turn round
//   it turns blue  he has ten seconds
//   it goes out    on the floor of a pit, or under falling water. In good air he can light it again
import { clamp } from '../core/rng';
import type { Vec } from '../core/hook';

export const AIR = {
  /** the flame begins to shrink at this much bad air (0 good, 1 none left), and is blue from here on */
  shrinks: 0.08, blue: 0.5,
  /** in air this bad it goes out, after so long (s) */
  dies: 0.93, dying: 1.2,
  /** seconds he has once it is blue; and how much faster good air gives them back */
  breath: 10, back: 4,
  /** with the flame blue he coughs: the first time after so long, then every so often, and each takes so long (s) */
  cough: { first: 0.5, every: 2.1, takes: 0.6 },
  /** how fast he goes with no breath left, and in the middle of a cough (1 is as he pleases) */
  slowest: 0.5, coughing: 0.35,
  /** good air and quiet for this long, and he can strike a match (s) */
  calm: 5,
  /** how far a full draught lays the flame over (radians) */
  lean: 1.2,
  /** so far before the mouth of a dead end dust begins to fall (m) */
  sinks: 2.6,
  /** metres from the draught's way at which half of it is felt */
  reach: 3.2,
} as const;

/** Air that gets worse from `a` to `b` along one axis, inside a box. Along y with a over b it lies in a pit like water */
export interface Pocket { min: Vec; max: Vec; along: 'x' | 'y' | 'z'; a: number; b: number; worst?: number }
/** The way the good air comes, from where it enters to where it is lost. */
/** A hole that good air comes out of: a jet, level, felt less the farther from it */
export interface Vent { at: Vec; x: number; z: number; reach: number }
export interface AirPlan { pockets: readonly Pocket[]; draught: readonly Vec[]; vents?: readonly Vent[]; /** dead ends: from `a` to `b` whatever blows outside dies away */ still?: readonly Pocket[]; /** water that falls here puts a flame out */ drips?: readonly { min: Vec; max: Vec }[] }
export interface Here { /** 0 good, 1 none left */ bad: number; /** the way the air moves, level; its length is how strong, 0 to 1 */ x: number; z: number; /** under falling water */ wet: boolean }

const inside = (p: Vec, b: { min: Vec; max: Vec }): boolean => p.x >= b.min.x && p.x <= b.max.x && p.y >= b.min.y && p.y <= b.max.y && p.z >= b.min.z && p.z <= b.max.z;
const ease = (v: number): number => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };

export class Air {
  constructor(readonly plan: AirPlan) {}
  /** at a point: the lamp's for the flame, his mouth for the breath */
  at(p: Vec): Here {
    let bad = 0;
    for (const o of this.plan.pockets) if (inside(p, o)) bad = Math.max(bad, clamp((p[o.along] - o.a) / (o.b - o.a), 0, 1) * (o.worst ?? 1));
    const flow = this.flow(p); let k = 1 - ease(bad * 2);
    for (const o of this.plan.still ?? []) if (inside(p, o)) k *= 1 - clamp((p[o.along] - o.a) / (o.b - o.a), 0, 1);
    return { bad, x: flow.x * k, z: flow.z * k, wet: !!this.plan.drips?.some((d) => inside(p, d)) };
  }
  /** 0 to 1: how near this is to the mouth of a dead end. What the air carries falls down there; farther in it hangs */
  sinks(p: Vec): number {
    let k = 0;
    for (const o of this.plan.still ?? []) {
      const off = Math.hypot(p.x - clamp(p.x, o.min.x, o.max.x), p.y - clamp(p.y, o.min.y, o.max.y), p.z - clamp(p.z, o.min.z, o.max.z));
      k = Math.max(k, 1 - (off || Math.abs(p[o.along] - o.a)) / AIR.sinks);
    }
    return ease(k * 1.6);
  }
  /** 0 to 1: how loud the air is to him who stands here. It grows all the way to where the air comes in */
  roar(p: Vec): number {
    const way = this.plan.draught, long = way.map((b, i) => (i ? Math.hypot(b.x - way[i - 1].x, b.y - way[i - 1].y, b.z - way[i - 1].z) : 0)), all = long.reduce((sum, l) => sum + l, 0); let best = 0, gone = 0;
    for (let i = 1; i < way.length; gone += long[i++]) {
      const a = way[i - 1], b = way[i], u = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y) + (p.z - a.z) * (b.z - a.z)) / (long[i] * long[i] || 1), 0, 1);
      const far = Math.hypot(p.x - a.x - (b.x - a.x) * u, p.y - a.y - (b.y - a.y) * u, p.z - a.z - (b.z - a.z) * u);
      best = Math.max(best, (1 - (0.85 * (gone + long[i] * u)) / all) / (1 + (far / 6) ** 2));
    }
    for (const v of this.plan.vents ?? []) best = Math.max(best, 0.75 / (1 + (Math.hypot(p.x - v.at.x, p.y - v.at.y, p.z - v.at.z) / v.reach) ** 2));
    return best;
  }
  /** away from where the good air comes in, along its way; weaker with every metre beside it */
  private flow(p: Vec): { x: number; z: number } {
    const way = this.plan.draught; let x = 0, z = 0, all = 0;
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; if (!l2) continue;
      const u = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / l2, 0, 1), far = Math.hypot(p.x - a.x - dx * u, p.z - a.z - dz * u, (p.y - a.y - (b.y - a.y) * u) * 0.5);
      // (near a bend both parts are felt, so the flame swings over and does not jump)
      const w = 1 / (0.15 + far * far) ** 2, l = Math.sqrt(l2), k = 1 / (1 + (far / AIR.reach) ** 4);
      x += (dx / l) * k * w; z += (dz / l) * k * w; all += w;
    }
    if (all) { x /= all; z /= all; }
    for (const v of this.plan.vents ?? []) { const k = 1 / (1 + (Math.hypot(p.x - v.at.x, (p.y - v.at.y) * 0.5, p.z - v.at.z) / v.reach) ** 4); x += v.x * k; z += v.z * k; }
    return { x, z };
  }
}

/** The flame. It follows the air with a little sloth, as a flame does, and never moves because he does: it is in a glass. */
export class Lamp {
  lit = true;
  /** 0 to 1 */
  tall = 1;
  blue = 0;
  /** radians over, in the world: the way it is blown */
  readonly lean = { x: 0, z: 0 };
  /** since it was put out, or since the last trouble there (s) */
  calm = 0;
  private choking = 0;

  /** what puts it out: bad air, water, a lamp breaker */
  out(): void { if (!this.lit) return; this.lit = false; this.calm = 0; this.choking = 0; }
  /** `quiet`: no foe is near */
  canLight(here: Here, quiet = true): boolean { if (!quiet) this.calm = 0; return !this.lit && quiet && !here.wet && here.bad < AIR.blue && this.calm >= AIR.calm; }
  light(): void { this.lit = true; this.tall = 0.15; this.blue = 0; this.choking = 0; }

  tick(dt: number, here: Here): void {
    const near = (is: number, to: number, rate: number): number => is + (to - is) * (1 - Math.exp(-rate * dt)), a = AIR;
    if (!this.lit) { this.calm += dt; this.tall = near(this.tall, 0, 20); return; }
    if (here.wet) { this.out(); return; }
    this.choking = here.bad >= a.dies ? this.choking + dt : 0;
    if (this.choking > a.dying) { this.out(); return; }
    // half its size by the time it turns, and most of that at the start: that is the warning
    this.tall = near(this.tall, here.bad <= a.shrinks ? 1 : here.bad < a.blue ? 1 - 0.55 * ((here.bad - a.shrinks) / (a.blue - a.shrinks)) ** 0.55 : 0.45 - 0.25 * ((here.bad - a.blue) / (1 - a.blue)), 9);
    this.blue = near(this.blue, ease((here.bad - a.blue + 0.06) / 0.08), 9);
    this.lean.x = near(this.lean.x, here.x * a.lean, 5); this.lean.z = near(this.lean.z, here.z * a.lean, 5);
  }
}

/** His own ten seconds. They run whether the lamp is lit or not. */
export class Breath {
  /** seconds left */
  left: number = AIR.breath;
  private choke = 0;
  /** seconds since the last cough began */
  private since = 99;
  /** he has just begun to cough */
  coughs = false;
  get gone(): boolean { return this.left <= 0; }
  /** 0 to 1: how dark the edges of the picture are, and how loud he breathes */
  get dark(): number { return ease(1 - this.left / AIR.breath); }
  /** 0 to 1 and back: a cough that has him now */
  get cough(): number { return this.since < AIR.cough.takes ? Math.sin((Math.PI * this.since) / AIR.cough.takes) : 0; }
  /** how much of his own speed he has. He feels it in his hands before it is too late */
  get pace(): number { return (AIR.slowest + (1 - AIR.slowest) * (this.left / AIR.breath) ** 0.7) * (1 - (1 - AIR.coughing) * this.cough); }
  tick(dt: number, bad: number): void {
    this.since += dt; this.coughs = false;
    this.choke = bad >= AIR.blue ? this.choke + dt : 0;
    if (this.choke > AIR.cough.first && this.since > AIR.cough.every) { this.since = 0; this.coughs = true; }
    this.left = clamp(this.left + (bad >= AIR.blue ? -dt : dt * AIR.back), 0, AIR.breath);
  }
  full(): void { this.left = AIR.breath; this.choke = 0; this.since = 99; }
}
