// The two queues at the one tap: who stands in them, how they move up, step aside for him, draw back from a fight, and close up round the tap together.
// They are the street's own cheap people (zone/people.ts, brings), and nobody can hurt them. Metres and angles as in where.ts.
import { hash2 } from '../../core/rng';
import type { Vec } from '../../core/hook';
import type { Pose } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import type { RGB } from '../../town/clothes';
import { RAD, on, toCity } from './where';

export type Side = 0 | 1;
/** Where the water comes, and the line between the two: this street stands along its houses, the other along the rail */
export const TAPS = { deg: -65.4, r: 38.21 } as const, CHALK = { r: 35.65, from: -58, to: -73.5 } as const;
export const at = (deg: number, r: number, y = 0.03): Vec => toCity(...on(deg, r, y));
/** first place, degrees to the next one, metres from the middle, where they look (from the way out to the houses), who is served, and the way back to the end */
const QUEUE = [
  { first: -62.9, step: 0.92, r: 36.95, turn: -62, serves: [-64.35, 37.2], back: [[-63.3, 36.1], [-56.6, 36.1]] },
  { first: -67.3, step: -0.9, r: 34.2, turn: 128, serves: [-66.45, 37.2], back: [[-67.1, 35.05], [-74.4, 35.05]] },
] as const;
/** a man goes so fast (m/s), and when they close up */
const PACE = 1.15, CLOSES = 2.1;
/** round the tap: m from it, and how many stand in that row */
const RING = [[1.5, 7], [2.15, 11]] as const;
export interface Place { at: Vec; facing: number }
export const placeOf = (side: Side, n: number, seed = 0): Place => { const q = QUEUE[side], deg = q.first + q.step * n; return { at: at(deg, q.r + (hash2(seed, 4) - 0.5) * 0.16), facing: (deg + q.turn + (hash2(seed, 5) - 0.5) * 34) * RAD }; };
export const served = (side: Side): Place => { const [deg, r] = QUEUE[side].serves; return { at: at(deg, r), facing: (TAPS.deg + (side ? 14 : -14)) * RAD }; };
/** shoulder to shoulder, looking out: `n` of `of`, from this street's side to the other's */
export function ringOf(n: number): Place {
  const row = n < RING[0][1] ? 0 : 1, [m, many] = RING[row], k = row ? n - RING[0][1] : n, a = ((k + 0.5) / many - 0.5) * (row ? 158 : 150), tap = at(TAPS.deg, 37.75), out = (TAPS.deg + 180 + a) * RAD; return { at: { x: tap.x + Math.sin(out) * m, y: tap.y, z: tap.z + Math.cos(out) * m }, facing: out };
}

const VOICES = ['porter', 'shop', 'granny', 'tiles', 'bun', 'porter', 'shop', 'skewer'] as const, WAITS: readonly Pose[] = ['fold', 'hip', 'behind', 'pockets', 'fold', 'old'];
/** two streets, two colours: green-blue here, brick and ochre there. (No deep blue: that is the railway's) */
const COATS: readonly (readonly RGB[])[] = [[[0.035, 0.15, 0.16], [0.05, 0.19, 0.17], [0.07, 0.2, 0.23], [0.03, 0.11, 0.115]], [[0.36, 0.1, 0.045], [0.42, 0.21, 0.05], [0.27, 0.06, 0.035], [0.45, 0.27, 0.09]]];

export class Waiter implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; pose: Pose | null; holds: Live['holds'] = []; seat?: number; readonly wears: NonNullable<Live['wears']>;
  /** where they stand by the rules; `pos` is that and the step aside */ readonly base: Vec; way: Vec[] = []; turns: number; pace = PACE; /** carries a full can */ laden = false; private readonly off = { x: 0, z: 0 }; readonly waits: Pose;
  constructor(readonly side: Side, readonly n: number) {
    const seed = 5200 + side * 400 + n * 37, coat = COATS[side]![n % 4]!; this.who = { id: `the-well/tap/${side}/${n}`, role: 'watcher', voice: VOICES[(n + side * 3) % 8]!, seed, pace: 0, stops: [], walks: [] };
    const p = placeOf(side, n, seed); this.base = p.at; this.pos = { ...p.at }; this.facing = this.turns = p.facing; this.waits = this.pose = WAITS[(n * 5 + side * 2) % WAITS.length]!; this.wears = { coat, trim: coat.map((v) => v * 0.45) as unknown as RGB, legs: [[0.045, 0.045, 0.05], [0.1, 0.075, 0.05], [0.06, 0.07, 0.08]][(n + side) % 3] as unknown as RGB };
  }
  get stands(): boolean { return !this.way.length; }
  /** by these points, and there he turns that way */ goes(way: readonly Vec[], facing: number, pace = PACE): void { this.way = way.map((p) => ({ ...p })); this.turns = facing; this.pace = pace; }
  put({ at: p, facing }: Place): void { Object.assign(this.base, p); Object.assign(this.pos, p); this.way = []; this.facing = this.turns = facing; this.off.x = this.off.z = 0; }
  /** `him`: he makes room for; `foes`: he draws back from */
  tick(dt: number, him: Vec, foes: readonly Vec[], shut = false): void {
    const { base, off, pos } = this, to = this.way[0], x0 = pos.x, z0 = pos.z; let want = this.turns, walks = false;
    if (to) { const dx = to.x - base.x, dz = to.z - base.z, d = Math.hypot(dx, dz), s = this.pace * dt; if (d <= s) { base.x = to.x; base.z = to.z; this.way.shift(); } else { base.x += (dx / d) * s; base.z += (dz / d) * s; walks = true; if (d > 0.12) want = Math.atan2(dx, dz); } }
    let ox = 0, oz = 0, near = Infinity; const away = (p: Vec, room: number, least: number): number => { const dx = base.x - p.x, dz = base.z - p.z, d = Math.hypot(dx, dz); if (d < room && Math.abs(p.y - base.y) < 2) { const k = (room - d) * least / Math.max(d, 0.05); ox += dx * k; oz += dz * k; } return d; };
    away(him, 0.85, 1); if (!shut) for (const f of foes) near = Math.min(near, away(f, 1.9, 0.6)); const most = Math.hypot(ox, oz) / 0.75; if (most > 1) { ox /= most; oz /= most; } const e = 1 - Math.exp(-6 * dt); off.x += (ox - off.x) * e; off.z += (oz - off.z) * e;
    pos.x = base.x + off.x; pos.z = base.z + off.z; pos.y = base.y; const { vel } = this; vel.x = dt ? (pos.x - x0) / dt : 0; vel.z = dt ? (pos.z - z0) / dt : 0; const fast = Math.hypot(vel.x, vel.z); if (!walks && fast < 0.3) vel.x = vel.z = 0; this.doing = fast > 0.3 ? 'walk' : 'stand';
    const turn = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing)); this.facing += Math.sign(turn) * Math.min(Math.abs(turn), 5 * dt); this.scared = near;
  }
  /** m to the nearest who fights */ scared = Infinity;
}

/** Both queues, with their order. `rows`: who stands in each, the first is served */
export class Queues {
  readonly all: Waiter[]; private readonly rows: [Waiter[], Waiter[]]; private readonly fills = [0, 2.2]; private hush = false; mixed = false; closed = false; private clock = 0;
  constructor(readonly each: number) { this.all = ([0, 1] as const).flatMap((side) => Array.from({ length: each }, (_, n) => new Waiter(side, n))); this.rows = [this.all.filter((w) => !w.side), this.all.filter((w) => w.side)]; }
  /** as before anybody was served */
  begins(): void { this.closed = this.mixed = this.hush = false; this.rows[0] = this.all.filter((w) => !w.side); this.rows[1] = this.all.filter((w) => w.side); for (const side of [0, 1] as const) this.rows[side].forEach((w, n) => { w.put(placeOf(side, n, w.who.seed)); w.laden = false; w.holds = []; }); }
  /** the first of each goes to the water */
  opens(): void { for (const side of [0, 1] as const) { const p = served(side); this.rows[side][0]!.goes([p.at], p.facing); } }
  private served(side: Side): void {
    const row = this.rows[side], w = row.shift(); if (!w) return; const to = this.mixed ? (1 - side) as Side : side, q = QUEUE[side], end = this.rows[to], tail = placeOf(to, Math.min(this.each, end.length + 1) - 1, w.who.seed); w.laden = true; w.holds = [];
    // (once they are one street, whoever was served here goes to the end of the other row)
    w.goes([...(to === side ? q.back.map(([d, r]) => at(d, r)) : [at(q.back[0][0], q.back[0][1]), at(-65.3, 35.6), at(QUEUE[to].back[1][0], QUEUE[to].back[1][1])]), tail.at], tail.facing); end.push(w); this.rows[side].forEach((x, n) => { if (x === w || x.way.length > 1) return; const p = n ? placeOf(side, n, x.who.seed) : served(side); x.goes([p.at], p.facing); });
  }
  /** Not one of them moves any more: whoever was on the way stands in the row again. `now`: at once, for the picture changes in the same moment */
  hushes(now: boolean): void { this.hush = true; for (const side of [0, 1] as const) this.rows[side].forEach((w, n) => { const p = placeOf(side, n, w.who.seed); w.laden = false; if (now) w.put(p); else w.goes([p.at], p.facing); }); }
  /** everybody round the tap, both streets by turns */
  closes(): void {
    this.closed = this.hush = true; const left = ([0, 1] as const).map((side) => this.all.filter((w) => w.side === side)); let next = 0;
    for (const n of this.all.map((_, i) => this.spread(i)).sort((a, b) => a - b)) { const w = left[next]!.shift() ?? left[1 - next]!.shift()!, p = ringOf(n); next = 1 - next; w.laden = false; w.goes([p.at], p.facing, CLOSES); }
  }
  /** from the middle of the ring to its ends, so that no gap is left when they are few */
  private spread(n: number): number { const [first, second] = [RING[0][1], RING[1][1]], mid = (k: number, many: number): number => (many >> 1) + (k % 2 ? 1 : -1) * ((k + 1) >> 1); return n < first ? mid(n, first) : first + mid(n - first, second); }
  /** they stand as one street now, and the filling goes on */
  reopens(): void { this.closed = false; this.hush = false; this.mixed = true; const by = [...this.all].sort((a, b) => a.n - b.n || a.side - b.side); this.rows[0] = by.filter((_, i) => i % 4 === 0 || i % 4 === 3); this.rows[1] = by.filter((_, i) => i % 4 === 1 || i % 4 === 2); for (const side of [0, 1] as const) this.rows[side].forEach((w, n) => { const p = n ? placeOf(side, n, w.who.seed) : served(side); w.goes([p.at], p.facing); }); }
  /** home, each to a street's end; whoever is out of sight there is gone */
  leaves(): void { this.closed = false; this.all.forEach((w, i) => { const out = i % 2 ? [at(-71, 35.2 + (i % 3) * 0.4), at(-84, 35.6 + (i % 3) * 0.5), at(-98, 35.6)] : [at(-60, 35.9 + (i % 3) * 0.3), at(-53, 36.4), at(-40, 36 + (i % 3) * 0.4)]; w.goes(out, w.facing, 1 + (i % 4) * 0.12); }); }
  /** `runs`: the water; it gives how many were filled just now */
  tick(dt: number, runs: boolean, rate: number, him: Vec, foes: readonly Vec[], tap: Vec): void {
    this.clock += dt; if (runs) for (const side of [0, 1] as const) { if (this.rows[side][0]?.stands) this.fills[side]! += dt * rate; if (this.fills[side]! > 4.4) { this.fills[side] = 0; this.served(side); } }
    const lead = this.rows.map((r) => r[0]);
    for (const w of this.all) {
      w.tick(dt, him, foes, this.closed); const { stands, scared } = w; if (w.laden && stands) w.laden = false;
      w.pose = this.closed ? (stands ? (w.n % 3 === 1 ? 'hip' : 'fold') : null) : scared < 1.7 ? 'shields' : scared < 3.2 ? 'startled' : w.laden ? 'bag' : !stands ? null : lead.includes(w) && runs ? 'wash' : w.waits;
      const h = Math.hypot(him.x - w.pos.x, him.z - w.pos.z); w.look = this.closed ? null : scared < 5 || (!this.hush && h < 2.6 && Math.sin(this.clock * 0.6 + w.who.seed) > 0) ? { x: him.x, y: him.y + 1.5, z: him.z } : lead.includes(w) ? { x: tap.x, y: tap.y + 0.9, z: tap.z } : null;
    }
  }
}
