// Pigeons: a flock pecks about on the open paving. Whoever runs at them, or fights near them, sends the whole flock up; it
// goes round over the place a few times and comes down where it was once there is room. No three.js here (air.ts draws them).
import type { Vec } from '../core/hook';
import { angDiff, hash2, hashStr } from '../core/rng';
import type { Flock } from './spots';

/** somebody faster than this (m/s) sends them up from this far; somebody slower has to walk right into them (m) */
const FAST = 3.4,
  RUNS = 6,
  WALKS = 1.5;
/** a fight sends them up from this far, and nothing lands with anybody nearer than this (m) */
const FIGHT = 14,
  ROOM = 9;
/** s in the air at least, and m over the paving they go round at */
const AWAY = 9,
  HIGH = 7.5;
/** m/s in the air, how hard they turn (m/s2), and how often they beat their wings a second */
const FLIES = 8.5,
  TURNS = 16,
  BEATS = 6.5;
/** farther from the hero than this a flock stands still (m) */
const ASLEEP = 95;

export interface Bird {
  readonly pos: Vec;
  readonly vel: Vec;
  facing: number;
  /** nose down to peck, or up to climb (radians) */ pitch: number;
  /** 0 wings folded, 1 spread */ open: number;
  /** where the wings are in their beat (radians) */ beat: number;
  up: boolean;
  readonly perched: boolean;
  stride: number;
  walk: number;
  bank: number;
  head: number;
  readonly shade: number;
}
interface One extends Bird {
  home: Vec;
  goes: number;
  next: number;
  turn: number;
  seed: number;
  final: boolean;
  since: number;
  aim: Vec;
}

export class Birds {
  readonly all: One[] = [];
  private readonly flocks: { f: Flock; of: One[]; up: boolean; t: number; way: 1 | -1 }[] = [];
  private clock = 0;

  /** where a flock has just gone up, for whoever makes the sound; taken by taking it off the list */
  readonly rose: Vec[] = [];

  constructor(list: readonly Flock[]) {
    for (const f of list) {
      const seed = hashStr(f.id),
        of = Array.from({ length: f.many + (f.perches?.length ?? 0) }, (_, i): One => {
          const a = i * 2.4 + hash2(seed, i) * 0.9,
            r = f.wide * Math.sqrt((i + 0.5) / f.many);
          const shelf = f.perches?.[i - f.many];
          const home = shelf ? { x: shelf[0], y: shelf[1], z: shelf[2] } : { x: f.at[0] + Math.sin(a) * r, y: f.at[1], z: f.at[2] + Math.cos(a) * r };
          const facing = shelf ? roost(seed + i * 7) : hash2(seed, i, 1) * 6.28;
          return {
            pos: { ...home },
            aim: { ...home },
            vel: { x: 0, y: 0, z: 0 },
            facing,
            pitch: 0,
            open: 0,
            beat: hash2(seed, i, 2) * 6.28,
            up: false,
            shade: hash2(seed, i, 3),
            home,
            goes: Infinity,
            next: hash2(seed, i, 4) * 3,
            turn: facing,
            seed: seed + i * 7,
            perched: !!shelf,
            stride: 0,
            walk: 0,
            bank: 0,
            head: 0,
            final: false,
            since: 0,
          };
        });
      this.flocks.push({ f, of, up: false, t: 0, way: seed % 2 ? 1 : -1 });
      this.all.push(...of);
    }
  }
  /** how many are in the air */
  get flying(): number {
    return this.all.reduce((n, b) => n + (b.up ? 1 : 0), 0);
  }

  tick(dt: number, hero: Vec, vel: Vec, danger: readonly Vec[]): void {
    if (dt <= 0) return;
    this.clock += dt;
    const speed = Math.hypot(vel.x, vel.z),
      from = speed > FAST ? RUNS : speed > 0.4 ? WALKS : 0.7;
    for (const k of this.flocks) {
      const { f } = k,
        at = { x: f.at[0], y: f.at[1], z: f.at[2] },
        far = dist(hero, at);
      if (far > ASLEEP && !k.up) continue;
      const fights = danger.some(d => dist(d, at) < FIGHT);
      // A second close pass before the whole flock has landed should still
      // scatter the first arrivals. Do not restart the staggered takeoff.
      if ((!k.up || k.t > AWAY) && k.of.some(b => !b.up && !Number.isFinite(b.goes) && (fights || dist(b.pos, hero) < from))) {
        k.up = true;
        k.t = 0;
        this.rose.push(at);
        const by = fights ? danger.reduce((p, q) => (dist(q, at) < dist(p, at) ? q : p)) : hero;
        for (const b of k.of) if (!b.up) b.goes = this.clock + Math.max(0, dist(b.pos, by) - 2) / 22 + hash2(b.seed, Math.floor(this.clock)) * 0.22;
      }
      const clear = far > f.wide + ROOM && !fights;
      if (k.up) {
        k.t += dt;
        if (k.t > AWAY && clear && k.of.every(b => !b.up && b.goes === Infinity)) k.up = false;
      }
      for (const [i, b] of k.of.entries())
        if (b.up) this.fly(b, i, k, at, clear, dt);
        else if (this.clock > b.goes) this.off(b, hero, !!f.perches);
        else this.peck(b, dt);
    }
  }
  private off(b: One, hero: Vec, loft: boolean): void {
    const x = b.pos.x - hero.x,
      z = b.pos.z - hero.z,
      d = Math.hypot(x, z) || 1,
      r = hash2(b.seed, Math.floor(this.clock), 5) - 0.5;
    b.up = true;
    b.goes = Infinity;
    b.walk = 0;
    b.since = 0;
    b.final = false;
    b.vel.x = (x / d + r) * 3.4;
    b.vel.z = (z / d - r) * 3.4;
    b.vel.y = 4.6 + r * 1.6;
    if (b.perched) {
      b.vel.x = r;
      b.vel.z = -4.55;
      b.vel.y = 0.48;
    } else if (loft) b.vel.z = Math.min(b.vel.z, 1.3);
    b.beat = 0.6;
  }
  private fly(b: One, i: number, k: { t: number; way: 1 | -1; f: Flock }, at: Vec, clear: boolean, dt: number): void {
    // The return route to a pigeonhole is under the upper landing. Line up
    // outside the eaves, descend, then coast the last few metres to the sill.
    const down = k.t > AWAY + hash2(b.seed, 8) * 3 && clear,
      loft = !!k.f.perches;
    b.since += dt;
    if (!down) b.final = false;
    const approach = down && b.perched && !b.final;
    const exit = b.perched && !down && b.pos.z > b.home.z - 2.8;
    const a = (k.t * (loft ? 1.3 : 0.62) + i * 0.11) * k.way + b.seed,
      wide = loft ? 3.6 + hash2(b.seed, 9) * 1.5 : k.f.wide + 6 + hash2(b.seed, 9) * 4;
    let tx = b.home.x,
      ty = b.home.y,
      tz = b.home.z;
    if (approach) {
      tz -= 3;
      ty += 0.4;
    } else if (exit) {
      tz -= 3.2;
      ty = b.pos.y + 0.06;
      tx = b.pos.x;
    } else if (!down) {
      tx = at.x + Math.sin(a) * wide;
      ty = at.y + (loft ? 3.65 : HIGH) + hash2(b.seed, 10) * (loft ? 1.7 : 3) + Math.sin(this.clock + i) * 0.68;
      tz = at.z + (loft ? -1.9 + Math.cos(a) * wide * 0.66 : Math.cos(a) * wide);
    }
    const x = tx - b.pos.x,
      y = ty - b.pos.y,
      z = tz - b.pos.z,
      d = Math.hypot(x, y, z) || 0.0001;
    const fast = down ? Math.min(b.final ? 3 : FLIES, 0.095 + d * (b.final ? 2.8 : 2.3)) : exit ? 4.55 : loft ? 6.1 : FLIES;
    const gx = (x / d) * fast - b.vel.x,
      gy = (y / d) * fast - b.vel.y,
      gz = (z / d) * fast - b.vel.z,
      g = Math.hypot(gx, gy, gz) || 1;
    const e = Math.min(g, TURNS * (down ? 1.6 : b.since < 0.26 ? 0.48 : 1) * dt) / g;
    b.vel.x += gx * e;
    b.vel.y += gy * e;
    b.vel.z += gz * e;
    // Leave room to bank above the clothes line, including on an aborted
    // approach. Brake towards the open side before the edge of the roof.
    if (loft && !exit && !b.final) b.vel.z = Math.min(b.vel.z, Math.max(0, (at.z + 2.7 - b.pos.z) * 3.5));
    if (exit) b.vel.y = Math.min(b.vel.y, 0.58);
    b.pos.x += b.vel.x * dt;
    b.pos.y = Math.max(at.y, b.pos.y + b.vel.y * dt);
    b.pos.z += b.vel.z * dt;
    const flat = Math.hypot(b.vel.x, b.vel.z);
    let heading = flat > 0.16 ? Math.atan2(b.vel.x, b.vel.z) : b.facing;
    if (b.final && d < 1.04) heading = roost(b.seed);
    const turn = angDiff(b.facing, heading);
    b.facing += turn * Math.min(1, dt * (b.final ? 11 : 9));
    b.bank += ((flat > 2 && !down && !exit ? -Math.max(-0.5, Math.min(0.5, turn * 1.65)) : 0) - b.bank) * Math.min(1, dt * 8);
    b.head *= Math.max(0, 1 - dt * 12);
    b.pitch += ((down && d < 1.15 && !approach ? -0.36 : -Math.atan2(b.vel.y, flat + 1) * 0.6) - b.pitch) * Math.min(1, 7 * dt);
    const landing = down && !approach && d < 0.3;
    b.open += ((landing ? 0.23 + d * 2.5 : 1) - b.open) * Math.min(1, dt * 16);
    if (approach && d < 0.18) b.final = true;
    // They beat going up and coming in, and glide now and then in between.
    if (b.vel.y > 0.6 || (down && d < 5) || Math.sin(this.clock * 1.1 + b.seed) > -0.35) b.beat += dt * BEATS * 6.283 * (b.vel.y > 2 ? 1.35 : 1);
    else b.beat += angDiff(b.beat, 0.5) * Math.min(1, 8 * dt);
    if (landing && d < 0.015) {
      Object.assign(b.pos, b.home);
      Object.assign(b.aim, b.home);
      b.vel.x = b.vel.y = b.vel.z = 0;
      b.up = false;
      b.next = this.clock + hash2(b.seed, 11) * 2;
    }
  }
  private peck(b: One, dt: number): void {
    b.open = Math.max(0, b.open - dt * 5);
    b.bank *= Math.max(0, 1 - dt * 9);
    if (this.clock > b.next) {
      const n = Math.floor(this.clock * 3),
        w = hash2(b.seed, n);
      b.next = this.clock + 0.5 + w * 2.6;
      const ahead = b.facing + (hash2(b.seed, n, 1) - 0.5) * 2.2;
      b.turn = b.perched ? roost(b.seed) + (w - 0.5) * 0.24 : ahead;
      if (!b.perched && w < 0.5) {
        const x = b.pos.x + Math.sin(ahead) * 0.31,
          z = b.pos.z + Math.cos(ahead) * 0.31;
        if (Math.hypot(x - b.home.x, z - b.home.z) < 0.46) {
          b.aim.x = x;
          b.aim.z = z;
        } else Object.assign(b.aim, b.home);
      }
    }
    const x = b.aim.x - b.pos.x,
      z = b.aim.z - b.pos.z,
      d = Math.hypot(x, z),
      walking = d > 0.004;
    b.facing += angDiff(b.facing, walking ? Math.atan2(x, z) : b.turn) * Math.min(1, dt * 12);
    b.walk += ((walking ? 1 : 0) - b.walk) * Math.min(1, dt * 16);
    if (walking) {
      const s = Math.min(d, 0.39 * dt * b.walk);
      b.pos.x += (x / d) * s;
      b.pos.z += (z / d) * s;
      b.stride += (s * 6.283) / 0.109;
    }
    const left = b.next - this.clock,
      pecks = !b.perched && !walking && b.seed % 3 !== 0 && left < 1.1 ? Math.max(0, Math.sin(left * 11)) : 0;
    b.head += (Math.sin(this.clock * 2 + b.seed) * 0.23 + Math.sin(b.stride * 2) * b.walk * 0.17 - b.head) * Math.min(1, dt * 14);
    b.pitch += (pecks * 1.08 + b.walk * 0.11 + b.head * 0.1 - b.pitch) * Math.min(1, dt * 24);
  }
}
// Stand across the lip, clearing the back wall with the tail.
const roost = (seed: number): number => Math.PI + (seed % 2 ? 1 : -1) * 0.97;
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5, a.z - b.z);
