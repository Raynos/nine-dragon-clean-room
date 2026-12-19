// Pigeons: a flock pecks about on the open paving. Whoever runs at them, or fights near them, sends the whole flock up; it
// goes round over the place a few times and comes down where it was once there is room. No three.js here (air.ts draws them).
import type { Vec } from '../core/hook';
import { angDiff, hash2, hashStr } from '../core/rng';
import type { Flock } from './spots';

/** somebody faster than this (m/s) sends them up from this far; somebody slower has to walk right into them (m) */
const FAST = 3.4, RUNS = 6, WALKS = 1.5;
/** a fight sends them up from this far, and nothing lands with anybody nearer than this (m) */
const FIGHT = 14, ROOM = 9;
/** s in the air at least, and m over the paving they go round at */
const AWAY = 9, HIGH = 7.5;
/** m/s in the air, how hard they turn (m/s2), and how often they beat their wings a second */
const FLIES = 8.5, TURNS = 16, BEATS = 6.5;
/** farther from the hero than this a flock stands still (m) */
const ASLEEP = 95;

export interface Bird { readonly pos: Vec; readonly vel: Vec; facing: number; /** nose down to peck, or up to climb (radians) */ pitch: number; /** 0 wings folded, 1 spread */ open: number; /** where the wings are in their beat (radians) */ beat: number; up: boolean; readonly shade: number }
interface One extends Bird { home: Vec; goes: number; next: number; turn: number; seed: number }

export class Birds {
  readonly all: One[] = [];
  private readonly flocks: { f: Flock; of: One[]; up: boolean; t: number; way: 1 | -1 }[] = [];
  private clock = 0;

  /** where a flock has just gone up, for whoever makes the sound; taken by taking it off the list */
  readonly rose: Vec[] = [];

  constructor(list: readonly Flock[]) {
    for (const f of list) {
      const seed = hashStr(f.id), of = Array.from({ length: f.many }, (_, i): One => {
        const a = i * 2.4 + hash2(seed, i) * 0.9, r = f.wide * Math.sqrt((i + 0.5) / f.many), home = { x: f.at[0] + Math.sin(a) * r, y: f.at[1], z: f.at[2] + Math.cos(a) * r };
        return { pos: { ...home }, vel: { x: 0, y: 0, z: 0 }, facing: hash2(seed, i, 1) * 6.28, pitch: 0, open: 0, beat: hash2(seed, i, 2) * 6.28, up: false, shade: hash2(seed, i, 3), home, goes: Infinity, next: hash2(seed, i, 4) * 3, turn: 0, seed: seed + i * 7 };
      });
      this.flocks.push({ f, of, up: false, t: 0, way: seed % 2 ? 1 : -1 });
      this.all.push(...of);
    }
  }
  /** how many are in the air */
  get flying(): number { return this.all.reduce((n, b) => n + (b.up ? 1 : 0), 0); }

  tick(dt: number, hero: Vec, vel: Vec, danger: readonly Vec[]): void {
    if (dt <= 0) return;
    this.clock += dt;
    const speed = Math.hypot(vel.x, vel.z), from = speed > FAST ? RUNS : speed > 0.4 ? WALKS : 0.7;
    for (const k of this.flocks) {
      const { f } = k, at = { x: f.at[0], y: f.at[1], z: f.at[2] }, far = dist(hero, at);
      if (far > ASLEEP && !k.up) continue;
      const fights = danger.some((d) => dist(d, at) < FIGHT);
      if (!k.up && (fights || (far < f.wide + from + 1 && k.of.some((b) => dist(b.pos, hero) < from)))) {
        k.up = true; k.t = 0; this.rose.push(at);
        // (the nearest first, and the rest because those went)
        const by = fights ? danger.reduce((p, q) => (dist(q, at) < dist(p, at) ? q : p)) : hero;
        for (const b of k.of) b.goes = this.clock + Math.max(0, dist(b.pos, by) - 2) / 22 + hash2(b.seed, Math.floor(this.clock)) * 0.22;
      }
      const clear = far > f.wide + ROOM && !fights;
      if (k.up) { k.t += dt; if (k.t > AWAY && clear && k.of.every((b) => !b.up && b.goes === Infinity)) k.up = false; }
      for (const [i, b] of k.of.entries()) if (b.up) this.fly(b, i, k, at, clear, dt); else if (this.clock > b.goes) this.off(b, hero); else this.peck(b, dt);
    }
  }
  private off(b: One, hero: Vec): void {
    const x = b.pos.x - hero.x, z = b.pos.z - hero.z, d = Math.hypot(x, z) || 1, r = hash2(b.seed, Math.floor(this.clock), 5) - 0.5;
    b.up = true; b.goes = Infinity;
    b.vel.x = (x / d + r) * 3.4; b.vel.z = (z / d - r) * 3.4; b.vel.y = 4.6 + r * 1.6;
  }
  private fly(b: One, i: number, k: { t: number; way: 1 | -1; f: Flock }, at: Vec, clear: boolean, dt: number): void {
    // round over the place, each a little higher or wider than the next; then down to where they were
    const down = k.t > AWAY + hash2(b.seed, 8) * 3 && clear, a = (k.t * 0.62 + i * 0.11) * k.way + b.seed, wide = k.f.wide + 6 + hash2(b.seed, 9) * 4;
    const to = down ? b.home : { x: at.x + Math.sin(a) * wide, y: at.y + HIGH + hash2(b.seed, 10) * 3 + Math.sin(this.clock + i), z: at.z + Math.cos(a) * wide };
    const x = to.x - b.pos.x, y = to.y - b.pos.y, z = to.z - b.pos.z, d = Math.hypot(x, y, z) || 1, fast = down ? Math.min(FLIES, 0.9 + d * 1.5) : FLIES;
    const gx = (x / d) * fast - b.vel.x, gy = (y / d) * fast - b.vel.y, gz = (z / d) * fast - b.vel.z, g = Math.hypot(gx, gy, gz) || 1, e = Math.min(g, TURNS * (down ? 1.6 : 1) * dt) / g;
    b.vel.x += gx * e; b.vel.y += gy * e; b.vel.z += gz * e;
    b.pos.x += b.vel.x * dt; b.pos.y = Math.max(at.y, b.pos.y + b.vel.y * dt); b.pos.z += b.vel.z * dt;
    const flat = Math.hypot(b.vel.x, b.vel.z);
    if (flat > 0.3) b.facing += angDiff(b.facing, Math.atan2(b.vel.x, b.vel.z)) * Math.min(1, 9 * dt);
    b.pitch += ((down && d < 2 ? -0.5 : -Math.atan2(b.vel.y, flat + 1) * 0.7) - b.pitch) * Math.min(1, 6 * dt);
    b.open = Math.min(1, b.open + dt * 9);
    // they beat going up and coming in, and glide now and then in between
    if (b.vel.y > 0.6 || (down && d < 5) || Math.sin(this.clock * 1.1 + b.seed) > -0.35) b.beat += dt * BEATS * 6.283 * (b.vel.y > 2 ? 1.35 : 1);
    else b.beat += angDiff(b.beat, 0.5) * Math.min(1, 8 * dt);
    if (down && d < 0.14) { Object.assign(b.pos, b.home); b.vel.x = b.vel.y = b.vel.z = 0; b.up = false; b.next = this.clock + hash2(b.seed, 11) * 2; }
  }
  private peck(b: One, dt: number): void {
    b.open = Math.max(0, b.open - dt * 5);
    if (this.clock > b.next) {
      const n = Math.floor(this.clock * 3), w = hash2(b.seed, n);
      b.next = this.clock + 0.5 + w * 2.6; b.turn = (hash2(b.seed, n, 1) - 0.5) * 2.2;
      // two or three steps, never far from where they belong
      const ahead = b.facing + b.turn, s = w < 0.5 ? 0.35 : 0, x = b.pos.x + Math.sin(ahead) * s, z = b.pos.z + Math.cos(ahead) * s;
      if (Math.hypot(x - b.home.x, z - b.home.z) < 0.6) { b.vel.x = x; b.vel.z = z; } else { b.vel.x = b.home.x; b.vel.z = b.home.z; }
    }
    // (on the ground `vel` is where they walk to)
    if (b.vel.x || b.vel.z) { const x = b.vel.x - b.pos.x, z = b.vel.z - b.pos.z, d = Math.hypot(x, z), s = Math.min(d, 0.45 * dt); if (d > 0.01) { b.pos.x += (x / d) * s; b.pos.z += (z / d) * s; b.facing += angDiff(b.facing, Math.atan2(x, z)) * Math.min(1, 10 * dt); } }
    const left = b.next - this.clock, pecks = b.seed % 3 !== 0 && left < 1.1 ? Math.max(0, Math.sin(left * 11)) * 0.9 : 0;
    b.pitch += (pecks - b.pitch) * Math.min(1, 16 * dt);
  }
}
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5, a.z - b.z);
