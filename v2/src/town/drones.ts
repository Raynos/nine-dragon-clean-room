// The city's small freight: drones go round over a place on a lane of their own, one behind the other, with supper, a parcel
// or a lantern slung under them. They stop in the air before a balcony, and go up out of the way of whoever flies by. Bright
// and round, so that nobody takes them for anything that shoots. No three.js here (freight.ts draws them).
import type { Vec } from '../core/hook';
import { angDiff, hash2, hashStr } from '../core/rng';
import type { Lane } from './spots';

/** m/s on the way, how hard they speed up and slow down (m/s2), and s before a balcony, from and to */
const PACE = 5.2, PUSH = 2.6, WAITS = [3, 7] as const;
/** m from one to the next at least; how near somebody may come, and how far up it goes then */
const APART = 4.5, ROOM = 3.6, UP = 2.4;
/** no nearer than this does one hum at somebody (m), and not again for so long (s) */
const HEARD = 11, AGAIN = 5;

export interface Drone {
  readonly pos: Vec; facing: number;
  /** nose down, and over on its right side (radians) */
  pitch: number; roll: number;
  /** what hangs under it: 0 a steamer, 1 a parcel, 2 a lantern; and which of the colours it has */
  readonly load: 0 | 1 | 2; readonly coat: number; readonly seed: number;
}
interface One extends Drone { s: number; v: number; waits: number; next: number; up: number; hums: number }

/** the line through a lane's points, closed and round, a point about every half metre: x, y, z and the metres so far */
export function lineOfLane(l: Lane): { pts: Float32Array; length: number; stops: number[] } {
  const P = l.points, n = P.length, out: number[] = [], stops: number[] = [], STEPS = 24;
  let s = 0, last: readonly number[] | null = null;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => P[(i + k + n) % n]);
    for (let j = 0; j < STEPS; j++) {
      const t = j / STEPS, at = [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
      if (last) s += Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]);
      if (!j && l.stops?.includes(i)) stops.push(s);
      out.push(at[0], at[1], at[2], s); last = at;
    }
  }
  s += Math.hypot(out[0] - last![0], out[1] - last![1], out[2] - last![2]);
  out.push(out[0], out[1], out[2], s);
  return { pts: new Float32Array(out), length: s, stops };
}

export class Drones {
  readonly all: One[] = [];
  private readonly lanes: { line: ReturnType<typeof lineOfLane>; of: One[]; mid: Vec; wide: number }[] = [];
  private clock = 0;
  /** where one is heard going by, for whoever makes the sound; taken by taking it off the list */
  readonly hums: Vec[] = [];

  constructor(list: readonly Lane[]) {
    for (const l of list) {
      const line = lineOfLane(l), seed = hashStr(l.id), n = l.points.length, mid = { x: 0, y: 0, z: 0 };
      for (const [x, y, z] of l.points) { mid.x += x / n; mid.y += y / n; mid.z += z / n; }
      const of = Array.from({ length: l.many }, (_, i): One => ({
        pos: { x: 0, y: 0, z: 0 }, facing: 0, pitch: 0, roll: 0, load: Math.floor(hash2(seed, i, 1) * 3) as 0 | 1 | 2, coat: (seed + i) % 4, seed: hash2(seed, i, 2) * 6.283,
        s: ((i + 0.6 * hash2(seed, i)) / l.many) * line.length, v: PACE, waits: 0, next: 0, up: 0, hums: 0,
      }));
      for (const d of of) { while (d.next < line.stops.length && line.stops[d.next] < d.s) d.next++; if (d.next >= line.stops.length) d.next = 0; this.at(line, d.s, d.pos, d); }
      this.lanes.push({ line, of, mid, wide: Math.max(...l.points.map(([x, y, z]) => Math.hypot(x - mid.x, y - mid.y, z - mid.z))) });
      this.all.push(...of);
    }
  }
  /** m from there to the nearest lane's edge */
  far(p: Vec): number { return this.lanes.reduce((m, l) => Math.min(m, Math.hypot(p.x - l.mid.x, p.y - l.mid.y, p.z - l.mid.z) - l.wide), Infinity); }

  tick(dt: number, hero: Vec): void {
    if (dt <= 0) return;
    this.clock += dt;
    const was = { x: 0, y: 0, z: 0 };
    for (const { line, of } of this.lanes) for (const d of of) {
      const { length, stops } = line, gap = (b: One): number => ((b.s - d.s) % length + length) % length;
      let go = PACE;
      // to a stop, and off again from it; and never into whoever waits ahead
      if (stops.length) {
        const to = ((stops[d.next] - d.s) % length + length) % length;
        if (d.waits > 0) { go = 0; if ((d.waits -= dt) <= 0) d.next = (d.next + 1) % stops.length; }
        else if (to < 0.12 || to > length - 0.5) { go = 0; d.v = 0; d.waits = WAITS[0] + (WAITS[1] - WAITS[0]) * hash2(Math.floor(d.seed * 1000), Math.floor(this.clock)); }
        else go = Math.min(go, Math.max(0.25, Math.sqrt(2 * PUSH * 0.7 * to)));
      }
      for (const b of of) if (b !== d) { const m = gap(b); if (m < length / 2) go = Math.min(go, Math.max(0, (m - APART) * 1.2)); }
      const push = Math.max(-PUSH * 1.6 * dt, Math.min(PUSH * dt, go - d.v));
      d.v += push; d.s = (d.s + d.v * dt) % length;

      Object.assign(was, d.pos);
      const near = Math.hypot(d.pos.x - hero.x, d.pos.y - d.up - hero.y - 1, d.pos.z - hero.z);
      d.up += ((near < ROOM ? UP : 0) - d.up) * (1 - Math.exp(-(near < ROOM ? 5 : 1.2) * dt));
      const way = this.at(line, d.s, d.pos, null, d.facing), t = this.clock, from = d.facing;
      d.pos.y += d.up + Math.sin(t * 1.7 + d.seed) * 0.07;
      d.facing += angDiff(d.facing, way) * (1 - Math.exp(-3.5 * dt));
      // (it leans into where it is pushed, and over into a bend)
      const lean = 1 - Math.exp(-5 * dt);
      d.pitch += (0.05 * d.v + 0.11 * (push / dt) - d.pitch) * lean;
      d.roll += (Math.max(-0.5, Math.min(0.5, -angDiff(from, d.facing) / dt * d.v * 0.07)) + 0.03 * Math.sin(t * 2.3 + d.seed * 2) - d.roll) * lean;

      if (near < HEARD && t > d.hums) { d.hums = t + AGAIN; this.hums.push(d.pos); }
    }
  }

  /** where the line is `s` m along it, into `out`; the way it goes there, as a yaw, given to `d` at once if there is one */
  private at({ pts }: { pts: Float32Array }, s: number, out: Vec, d: One | null, facing = 0): number {
    let a = 0, b = pts.length / 4 - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (pts[m * 4 + 3] <= s) a = m; else b = m; }
    const p = a * 4, q = b * 4, k = (s - pts[p + 3]) / (pts[q + 3] - pts[p + 3] || 1), dx = pts[q] - pts[p], dz = pts[q + 2] - pts[p + 2];
    // (straight up or down it looks where it looked)
    const way = Math.hypot(dx, dz) > Math.abs(pts[q + 1] - pts[p + 1]) * 0.35 ? Math.atan2(dx, dz) : d ? Math.atan2(dx, dz) : facing;
    out.x = pts[p] + (pts[q] - pts[p]) * k; out.y = pts[p + 1] + (pts[q + 1] - pts[p + 1]) * k; out.z = pts[p + 2] + (pts[q + 2] - pts[p + 2]) * k;
    if (d) d.facing = way;
    return way;
  }
}
