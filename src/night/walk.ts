// How people go about the night market: each on a way of his own, there and back, with a stop where there is something to see. They keep off each
// other, off whoever stands and off him, and nobody is ever put anywhere: who comes to the end of a passage looks into the shop there and turns round.
import { angDiff, hash2 } from '../core/rng';
import type { Pose } from '../crowd/poses';

export type Stop = readonly [x: number, z: number, rests?: number, face?: number];
export interface Way { stops: readonly Stop[]; /** m/s */ pace?: number; /** how they stand at a stop */ rests?: Pose; /** a ring: from the last stop on to the first */ ring?: boolean }
export interface Body { x: number; z: number; /** they keep so far from it (m), if not as from the line to the lens */ room?: number }
export const WALK = { pace: 1.05, /** so near they give way to one another (m) */ room: 0.8, /** and stand still when he is before them (m) */ him: 1.1, /** so far they keep from the line between the lens and him (m) */ lens: 1.5, turn: 5, there: 0.3 } as const;

export class Walker {
  x: number; z: number; vx = 0; vz = 0; facing: number; /** waits so much longer (s) */ rest: number; private to: number; private by = 1; private stuck = 0;
  constructor(readonly way: Way, readonly seed: number, start = Math.floor(hash2(seed, 3) * way.stops.length)) { [this.x, this.z] = way.stops[start]; this.to = start; this.facing = way.stops[start][3] ?? 0; this.rest = hash2(seed, 5) * 5; }
  get rests(): boolean { return this.rest > 0; }
  private next(): void {
    const { way: { stops, ring } } = this; this.stuck = 0; if (ring) { this.to = (this.to + this.by + stops.length) % stops.length; return; }
    if (this.to + this.by < 0 || this.to + this.by >= stops.length) this.by = -this.by; this.to += this.by;
  }
  /** `lens`: points of the line from him to the lens */
  tick(dt: number, others: Iterable<Body>, him: Body, lens: readonly Body[] = []): void {
    if (this.rest > 0 && lens.some((o) => Math.hypot(o.x - this.x, o.z - this.z) < (o.room ?? WALK.lens) * 0.8)) { this.rest = 0; this.next(); }
    const { way: { stops, pace = WALK.pace } } = this; let gx = 0, gz = 0, want = this.facing;
    if (this.rest > 0) { this.rest -= dt; const f = stops[this.to][3]; if (f !== undefined) want = f; if (this.rest <= 0) this.next(); }
    else {
      const [x, z, rests] = stops[this.to], dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz), v = pace * (0.86 + 0.28 * hash2(this.seed, 7));
      if (d < WALK.there || this.stuck > 6) { if (rests && this.stuck <= 6) this.rest = rests * (0.6 + 0.8 * hash2(this.seed, Math.round(this.x * 10))); else this.next(); }
      else { gx = dx / d * v; gz = dz / d * v; }
    }
    const off = Math.hypot(him.x - this.x, him.z - this.z), before = off < WALK.him && gx * (him.x - this.x) + gz * (him.z - this.z) > 0; if (before) { gx *= 0.15; gz *= 0.15; }
    // (each goes past the other on his right: a push away, turned a little that way)
    const keep = (o: Body, room: number): void => { const x = this.x - o.x, z = this.z - o.z, d = Math.hypot(x, z); if (d >= room || d < 1e-4) return; const k = (room - d) / room * 1.5; gx += (x - z * 0.7) / d * k; gz += (z + x * 0.7) / d * k; };
    if (this.rest <= 0) for (const o of others) if (o !== this) keep(o, WALK.room); if (off < 0.6) keep(him, 0.6); for (const o of lens) keep(o, o.room ?? WALK.lens);
    const most = pace * 1.25, g = Math.hypot(gx, gz), k = g > most ? most / g : 1, soft = 1 - Math.exp(-7 * dt); this.vx += (gx * k - this.vx) * soft; this.vz += (gz * k - this.vz) * soft; if (Math.hypot(this.vx, this.vz) < 0.04) this.vx = this.vz = 0;
    this.x += this.vx * dt; this.z += this.vz * dt; const v = Math.hypot(this.vx, this.vz); if (this.rest <= 0 && v < 0.2) this.stuck += dt;
    if (v > 0.15) want = Math.atan2(this.vx, this.vz); const turn = angDiff(this.facing, want); this.facing += Math.sign(turn) * Math.min(Math.abs(turn), WALK.turn * dt);
  }
}
