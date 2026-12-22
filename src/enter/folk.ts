// Somebody in a small room: they know the one way through it, keep to it, and wait when he stands in it. They live in the sheet's own
// metres; what is drawn (crowd/view.ts: Live) is out in the world. No renderer here.
import type { Vec } from '../core/hook';
import type { Live } from '../crowd/view';
import type { Flat, Owner, Spot } from './homes';
import { doze, lie } from './lying';

/** where a room's sheet lies in the world, and how it is turned there (degrees, as Shape.at) */
export interface Frame { x: number; y?: number; z: number; turn: number }
const RAD = Math.PI / 180;
export function out(f: Frame, x: number, z: number, y = 0): Vec { const s = Math.sin(f.turn * RAD), c = Math.cos(f.turn * RAD); return { x: f.x + x * c + z * s, y: (f.y ?? 0) + y, z: f.z - x * s + z * c }; }
export function into(f: Frame, p: Vec): [x: number, z: number] { const s = Math.sin(f.turn * RAD), c = Math.cos(f.turn * RAD), x = p.x - f.x, z = p.z - f.z; return [x * c - z * s, x * s + z * c]; }

const far = (a: Flat, b: Flat): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** the nearest point of a line through the room, and how far along it that is: [x, z, the stretch] */
function on(way: readonly Flat[], p: Flat): [number, number, number] {
  let best: [number, number, number] = [way[0][0], way[0][1], 0], d = Infinity;
  for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1], [bx, bz] = way[i], l = (bx - ax) ** 2 + (bz - az) ** 2, k = l ? Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - az) * (bz - az)) / l)) : 0, q: Flat = [ax + (bx - ax) * k, az + (bz - az) * k];
    if (far(q, p) < d) { d = far(q, p); best = [q[0], q[1], i - 1 + k]; }
  }
  return best;
}
/** from one place in the room to another, along the way through it */
export function route(way: readonly Flat[], from: Flat, to: Flat, byA?: Flat, byB?: Flat): Flat[] {
  if (far(from, to) < 0.05) return [to];
  const a = on(way, byA ?? from), b = on(way, byB ?? to), mid: Flat[] = [];
  if (a[2] < b[2]) for (let i = Math.floor(a[2]) + 1; i <= Math.ceil(b[2]) - 1; i++) mid.push(way[i]); else for (let i = Math.ceil(a[2]) - 1; i >= Math.floor(b[2]) + 1; i--) mid.push(way[i]);
  const all: Flat[] = [...(byA ? [byA] : []), [a[0], a[1]], ...mid, [b[0], b[1]], ...(byB ? [byB] : []), to];
  return all.filter((p, i) => far(p, i ? all[i - 1] : from) > 0.02);
}
/** does he stand in it? */
export function blocked(path: readonly Flat[], from: Flat, him: Flat, wide = 0.55): boolean {
  let a = from; for (const b of path) { const q = on([a, b], him); if (far([q[0], q[1]], him) < wide) return true; a = b; } return false;
}

/** nobody walks into him: they stop so far off (m) */
const ROOM = 0.6, TURNS = 7;
export class Folk implements Live {
  readonly who: Live['who']; readonly pos: Vec = { x: 0, y: 0, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 };
  facing = 0; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; idle = true; act: Live['act'] = null; job: Live['job'] = null; seat: number | undefined; pose: Live['pose'] = null; holds: Live['holds'] = []; body?: string; wears?: Live['wears'];
  /** in the room, or on the way in or out of it */ here = false;
  asleep = false; hidden = false; /** on the way out */ leaving = false;
  /** they have run off, or were beaten: the clock does not bring them back yet */ away = false;
  /** somebody they turn to while they stand (in the room's metres) */ watch: Flat | null = null;
  at: Flat = [0, 0]; private to = 0; private path: Flat[] = []; private spot: Spot | null = null; private then: (() => void) | null = null; private by: Flat | undefined; private pace: number;
  constructor(readonly owner: Pick<Owner, 'id' | 'name' | 'voice' | 'seed' | 'pace' | 'kind' | 'hears'>, private readonly frame: Frame, private readonly way: readonly Flat[]) {
    this.pace = owner.pace;
    this.who = { id: owner.id, role: 'stroller', kind: owner.kind, voice: owner.voice as Live['who']['voice'], seed: owner.seed, pace: owner.pace, stops: [], walks: [] };
  }
  get walks(): boolean { return this.path.length > 0; }
  get turned(): number { return this.to; }
  /** is there at once */
  put(spot: Spot): void { this.here = true; this.at = spot.at; this.to = spot.face * RAD; this.facing = this.to + this.frame.turn * RAD; this.path = []; this.then = null; this.settle(spot); this.show(0); }
  /** walks there, and settles down to what is done there */
  go(spot: Spot, quick = 1, then: (() => void) | null = null): void {
    this.here = true; this.path = route(this.way, this.at, spot.at, this.by, spot.by); this.pace = this.owner.pace * quick; this.spot = spot; this.by = undefined; this.then = then; this.leaving = false; this.stand();
    if (!this.path.length) this.arrive();
  }
  /** out of the door, and gone */
  leave(outside: readonly Flat[], quick = 1, then: (() => void) | null = null): void { this.go({ at: outside[0], face: 0 }, quick, () => { this.here = this.leaving = false; then?.(); }); this.leaving = true; this.path.push(...outside.slice(1)); }
  /** would he be in their way? */
  stuck(outside: Flat, him: Flat): boolean { return blocked(route(this.way, this.at, outside, this.by), this.at, him); }
  /** stops where they are */
  halt(): void { this.path = []; this.then = this.spot = null; this.stand(); }
  /** gets up from where they sit or lie: a step back from it, into the room; or on the spot, where the way out of the seat is a longer one */
  rise(job: Live['job'] = null): void {
    if (this.walks) return;
    if (this.seat !== undefined) { const back = this.by; this.at = back ? (far(back, this.at) < 0.7 ? back : this.at) : [this.at[0] - Math.sin(this.to) * 0.45, this.at[1] - Math.cos(this.to) * 0.45]; }
    this.stand(); this.job = job;
  }
  private stand(): void { this.seat = undefined; this.pose = null; this.job = null; this.holds = []; this.asleep = this.hidden = false; }
  private settle(s: Spot): void { this.stand(); this.spot = s; this.by = s.by; this.seat = s.seat; this.pose = s.lie ? lie : s.doze ? doze : s.pose ?? null; this.job = s.seat !== undefined ? 'sit' : null; this.holds = s.holds ?? []; this.pos.y = (this.frame.y ?? 0) + (s.high ?? 0); }
  private arrive(): void { const { then, spot } = this; this.then = null; if (spot) this.settle(spot); if (spot) this.to = spot.face * RAD; then?.(); }
  /** `him`: in the room's metres, or null when he is nowhere near */
  tick(dt: number, him: Flat | null): void {
    let v = 0;
    if (this.path.length) {
      let step = this.pace * dt;
      while (this.path.length && step > 0) {
        const p = this.path[0], d = far(p, this.at), dir: Flat = d > 1e-6 ? [(p[0] - this.at[0]) / d, (p[1] - this.at[1]) / d] : [0, 1];
        if (d > 1e-6) this.to = Math.atan2(dir[0], dir[1]);
        // (he stands in the way: they wait for him to move, whatever hurry they are in)
        if (him && far(him, this.at) < ROOM && (him[0] - this.at[0]) * dir[0] + (him[1] - this.at[1]) * dir[1] > 0) { step = 0; break; }
        if (d <= step) { this.at = p; this.path.shift(); step -= d; v = this.pace; if (!this.path.length) this.arrive(); } else { this.at = [this.at[0] + dir[0] * step, this.at[1] + dir[1] * step]; v = this.pace; step = 0; }
      }
    } else if (this.watch && this.seat === undefined && !this.asleep && !this.hidden) this.to = Math.atan2(this.watch[0] - this.at[0], this.watch[1] - this.at[1]);
    this.show(v); const want = this.to + this.frame.turn * RAD, d = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing)); this.facing += d * Math.min(1, dt * TURNS);
  }
  private show(v: number): void {
    const { pos, frame } = this, p = out(frame, this.at[0], this.at[1]), w = this.to + frame.turn * RAD; pos.x = p.x; pos.z = p.z; if (v) pos.y = frame.y ?? 0;
    this.vel.x = Math.sin(w) * v; this.vel.z = Math.cos(w) * v; this.doing = v ? 'walk' : this.seat !== undefined ? 'sit' : 'stand'; this.idle = !v;
    this.look = this.watch && !this.asleep && !this.hidden ? out(frame, this.watch[0], this.watch[1], 1.55) : null;
  }
}
