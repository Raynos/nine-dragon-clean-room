// A porter's pole with a full basket on each end, on his shoulder (Carrier.corner). The baskets hang on ropes and swing with every start, stop and turn. Swing
// one too far and something falls out of it, and each thing lost costs time. So the quick way is a smooth one.
import type { Vec } from '../core/hook';

/** `each`: things in a basket at the start; `lost`: s for each that falls out; `word`: what they are, 'Fish' */
export interface Load { each: number; lost: number; word: string }
/** how heavy it is on him (0 to 1, LoadPose), m from his shoulder to each basket, and m of rope */
export const HEAVY = 0.35, REACH = 1.02, ROPE = 0.95;
/** how much of a jerk gets through the pole, which bends, and his hand on the rope; how soon the swing dies (share of critical) */
const GIVES = 0.27, DAMP = 0.16, G = 9.81;
/** rad: further than this and something falls out; and s before the next can fall out of the same basket */
export const SPILLS = 0.62; const NEXT = 0.55;
/** rad: from here on he sees that it will */
export const WARNS = 0.42;

/** the pole comes round after him: no faster than this (rad/s), and so much of what is left to turn each second */
const ROUND = 2.6, AFTER = 6;
/** it lies askew over his right shoulder, its front end out to the right (rad): so he, and whoever looks over his shoulder, sees both baskets */
const ASKEW = -0.6;

export interface Basket { /** how far it swings, in the world's x and z (rad) */ x: number; z: number; vx: number; vz: number; left: number; wait: number }
const fresh = (n: number): Basket => ({ x: 0, z: 0, vx: 0, vz: 0, left: n, wait: 0 });

export class Pole {
  /** before him and behind him */
  readonly baskets: readonly [Basket, Basket]; /** which way the pole points (rad) */ turn = 0; private was: Vec[] | null = null; private readonly speed: [Vec, Vec] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  constructor(readonly load: Load) { this.baskets = [fresh(load.each), fresh(load.each)]; }
  get left(): number { return this.baskets[0].left + this.baskets[1].left; }
  /** 0 hangs still, 1 spills */
  get swing(): number { return Math.max(...this.baskets.map((b) => Math.hypot(b.x, b.z))) / SPILLS; }
  /** where an end of the pole is: 0 before him, 1 behind him */
  static end(i: number, feet: Vec, turn: number): Vec { const k = i ? -REACH : REACH; return { x: feet.x + Math.sin(turn) * k, y: feet.y, z: feet.z + Math.cos(turn) * k }; }
  /** one step of the rules. How many fell out */
  tick(dt: number, feet: Vec, facing: number): number {
    const lies = facing + ASKEW; if (!this.was) this.turn = lies; const to = Math.atan2(Math.sin(lies - this.turn), Math.cos(lies - this.turn)); this.turn += Math.max(-ROUND, Math.min(ROUND, to * AFTER)) * dt;
    const ends = [0, 1].map((i) => Pole.end(i, feet, this.turn)), { was } = this; this.was = ends; if (!was || dt <= 0) return 0; let fell = 0;
    // (somebody put him elsewhere: the baskets come along)
    if (Math.hypot(ends[0]!.x - was[0]!.x, ends[0]!.z - was[0]!.z) > 2) return 0;
    this.baskets.forEach((b, i) => {
      const v = this.speed[i]!, x = (ends[i]!.x - was[i]!.x) / dt, z = (ends[i]!.z - was[i]!.z) / dt, w = Math.sqrt(G / ROPE), c = 2 * DAMP * w;
      b.vx += (-w * w * Math.sin(b.x) - c * b.vx) * dt - (x - v.x) * GIVES / ROPE; b.vz += (-w * w * Math.sin(b.z) - c * b.vz) * dt - (z - v.z) * GIVES / ROPE; v.x = x; v.z = z;
      b.x += b.vx * dt; b.z += b.vz * dt; const far = Math.hypot(b.x, b.z); b.wait = Math.max(0, b.wait - dt);
      // (it is no wheel: the ropes hold it back)
      if (far > 1.1) { b.x *= 1.1 / far; b.z *= 1.1 / far; b.vx *= 0.5; b.vz *= 0.5; }
      if (far > SPILLS && !b.wait && b.left) { b.left--; b.wait = NEXT; fell++; }
    });
    return fell;
  }
}
