// A string of paper globes between two galleries. Nine ties and a
// double pendulum at each. The knots are free to pass tension along
// the line. Only its two ends stay put.
import type { Vec } from '../../core/hook';
import { clamp, smooth } from '../../core/rng';

export interface Passing { pos: Vec; vel: Vec; open: number }
export type Rattle = (at: Vec) => void;
// Tie the high strand across the north side of the shaft. The two lower
// ones still cross under the flyer. The brackets use these very ends.
export const TIES = [
  [{ x: -7.6, y: 246.4, z: 115 }, { x: 9.6, y: 245.6, z: 106.5 }],
  [{ x: 9.6, y: 241.2, z: 107.5 }, { x: -7.6, y: 241.6, z: 119 }],
  // Bring the south eye one bay west. The tail still swings past his
  // shoulder on a deep return without lining up with the chase camera.
  [{ x: -2, y: 241, z: 105.4 }, { x: 4, y: 240.6, z: 122.6 }],
] as const;
const STEP = 1 / 120;
const G = 9.81;

class Knot {
  private a: number;
  private b: number;
  private c: number;
  constructor(public x: number, public y: number, public z: number, readonly loose: number) {
    this.a = x; this.b = y; this.c = z;
  }
  fly(x: number, y: number, z: number, drag: number): void {
    const { x: a, y: b, z: c } = this;
    this.x += (a - this.a) * drag + x * STEP * STEP;
    this.y += (b - this.b) * drag + (y - G) * STEP * STEP;
    this.z += (c - this.c) * drag + z * STEP * STEP;
    this.a = a; this.b = b; this.c = c;
  }
}

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function tie(a: Knot, b: Knot, span: number): void {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
  const f = (1 - span / Math.sqrt(x*x + y*y + z*z + 1e-12)) / (a.loose + b.loose);
  const u = f * a.loose, v = f * b.loose;
  a.x += x*u; a.y += y*u; a.z += z*u;
  b.x -= x*v; b.y -= y*v; b.z -= z*v;
}

export class Globe {
  readonly size: number;
  readonly body: Knot;
  readonly tip: Knot;
  readonly drop: number;
  readonly fringe: number;
  readonly phase: number;
  readonly on: boolean;
  readonly yellow: boolean;
  constructor(readonly hook: Knot, readonly west: Knot, readonly east: Knot, readonly index: number, seed: number) {
    const k = this.size = 1 + ((seed + index * 3) % 4) * .08;
    this.drop = .166 * k + .177 + .046 * Math.sin(seed + index * 3.41);
    this.fringe = k * .38;
    this.body = new Knot(hook.x, hook.y - this.drop, hook.z, 2.8);
    this.tip = new Knot(hook.x, this.body.y - this.fringe, hook.z, 18);
    this.phase = seed * 1.42 + index * 2.587;
    this.on = (seed + index) % 6 !== 0;
    this.yellow = index % 3 === 1;
  }

  move(t: number, h?: Passing): number {
    const { body: p, hook, phase } = this;
    // One gust reaches the near end first. The thread below the
    // lantern is lighter than the paper and flicks past it.
    const air = Math.sin(t * 1.94 + p.x * .32 + p.z * .45);
    const flutter = Math.sin(phase + t * 4.48);
    let x = .42 + air * .68, y = 0, z = .24 + flutter * .26 - air * .52;
    let contact = 0;
    if (h) {
      const dx = p.x - h.pos.x, dz = p.z - h.pos.z;
      const dy = p.y - h.pos.y - (1.15 + h.open * .94);
      const r2 = dx*dx + dz*dz;
      if (r2 < 16 && Math.abs(dy) < 3.4) {
        const r = Math.sqrt(r2 + .001);
        const speed = Math.min(26, Math.sqrt(h.vel.x ** 2 + h.vel.z ** 2 + h.vel.y ** 2));
        const gust = smooth(4, .45, r) * smooth(3.4, .28, Math.abs(dy));
        contact = gust * speed;
        const push = (contact * (2.68 + h.open) + 81 * smooth(.85 + h.open * .52, .28, r) * smooth(1.1, .26, Math.abs(dy))) / r;
        x += dx * push + gust * h.vel.x;
        y += gust * h.vel.y * .58;
        z += dz * push + gust * h.vel.z;
      }
    }
    hook.fly(x * .32, y * .35, z * .32, .992);
    p.fly(x, y, z, .989);
    this.tip.fly(x * 1.43 + flutter, y, z * 1.43 - air, .98);
    return contact;
  }
}

class Strand {
  readonly points: Knot[] = [];
  readonly lamps: Globe[] = [];
  private readonly spans: number[] = [];
  private after = 0;
  constructor(a: Vec, b: Vec, seed: number, pair: number) {
    const sag = distance(a, b) * .06;
    for (let i = 0; i <= 10; i++) {
      const u = clamp((i - .5 + (i % 2 ? -pair : pair)) / 9, 0, 1);
      const k = new Knot(a.x + (b.x-a.x) * u, a.y + (b.y-a.y) * u - sag * Math.sin(u * Math.PI), a.z + (b.z-a.z) * u, i && i < 10 ? 1 : 0);
      this.points.push(k);
      if (i > 0) this.spans.push(distance(k, this.points[i-1]!));
    }
    for (let i = 0; i < 9; i++) this.lamps.push(new Globe(this.points[i+1]!, this.points[i]!, this.points[i+2]!, i, seed));
  }
  step(time: number, h?: Passing, hear?: Rattle): void {
    for (const p of this.lamps) if (p.move(time, h) > 4.2 && time >= this.after) {
      this.after = time + .86;
      hear?.(p.body);
    }
    // Reverse each pass so the free portion does not creep to one end.
    for (let j = 0; j < 5; j++) {
      for (let k = 0; k < 10; k++) {
        const i = j % 2 ? 9-k : k;
        tie(this.points[i]!, this.points[i+1]!, this.spans[i]!);
      }
      for (const p of this.lamps) {
        tie(p.body, p.tip, p.fringe);
        tie(p.hook, p.body, p.drop);
      }
    }
  }
}

export class Garlands {
  readonly strings = TIES.map(([a, b], i) => new Strand(a, b, 21 + i, i === 0 ? .21 : 0));
  readonly all = this.strings.flatMap(s => s.lamps);
  time = 0;
  private owed = 0;
  step(dt: number, h?: Passing, hear?: Rattle): void {
    if (!(dt > 0)) return;
    this.owed += Math.min(.1, dt);
    for (; this.owed >= STEP; this.owed -= STEP) {
      this.time += STEP;
      for (const string of this.strings) string.step(this.time, h, hear);
    }
  }
}
