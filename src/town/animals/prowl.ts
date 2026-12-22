import type { Vec } from '../../core/hook';
import { angDiff, hash2, hashStr } from '../../core/rng';
import { clamp, gap, path, smooth, type Path, type Street } from './footing';
import type { Home } from './homes';

/** where a street floods in the rain, and the drain in it, which a cat goes round */
const SQUARE_Y = 250, OUTLET = { x: -100.27, z: -30.6, run: 1.428 };

export type Neighbourhood = readonly { f: { pos: Vec } }[];
export type Mood = 'sit' | 'listen' | 'stalk' | 'bolt' | 'jump' | 'land';
const heading = (a: Vec, b: Vec) => Math.atan2(b.x - a.x, b.z - a.z);

// Prefer a dry route past the falling water. Only rank existing paths,
// including an escape through the puddle if it is the one safe way out.
export function crossesDrip(a:Vec,b:Vec,rain:number) {
  if(rain<=.01 || Math.abs(a.y-SQUARE_Y)>.18 || Math.abs(b.y-SQUARE_Y)>.18) return false;
  const x=OUTLET.x-a.x, z=OUTLET.z-a.z, dx=b.x-a.x, dz=b.z-a.z;
  const f=clamp((x*dx+z*dz)/Math.max(.0001,dx*dx+dz*dz));
  return Math.hypot(x-f*dx,z-f*dz)<.31+.167*rain;
}

function cost(a: Vec, b: Vec) {
  return Math.abs(a.y - b.y) < 1.2 ? gap(a, b) : Infinity;
}

/** One cat at its regular counter. Feet and tail follow distance covered, including turns on the spot. */
export class StreetCat {
  readonly pos: Vec;
  readonly seed: number;
  readonly home: Vec;
  time = 0;
  facing: number;
  mood: Mood = 'sit';
  /** cycles of all four feet */
  stride = 0;
  pace = 0;
  turn = 0;
  seat = 1;
  watch = 0;
  /** gaze, in radians from body */
  look = 0;
  pitch = 0;
  fright = 0;
  /** 0 on paving, 1 near the middle of a jump */
  tuck = 0;
  tilt = 0;
  /** impulse just before takeoff and after touchdown */
  compress = 0;
  private way: Path | null = null;
  private walked = 0;
  private due = 3.15;
  private wait = 0;
  private moves = 0;
  private alarm: Vec | null = null;
  private lookout: Vec | null = null;
  private inspect = 0;
  constructor(
    readonly place: Home,
    readonly spots: Vec[],
    private readonly city: Street
  ) {
    this.pos = { ...spots[0] };
    this.home = spots[0];
    this.facing = place.face;
    this.seed = hashStr(place.id);
  }

  /** A run scatters the cat sooner than a walk. Other pedestrians yield a much shorter bubble. */
  private threat(hero: Vec, vel: Vec, danger: readonly Vec[], people: Neighbourhood): Vec | null {
    const nearby = cost(this.pos, hero),
      speed = Math.hypot(vel.x, vel.z);
    const perched = this.pos.y - hero.y > 0.54;
    if (nearby < (perched ? 0.88 : speed > 2.9 ? 3.6 : 1.59)) return hero;
    for (const p of danger) if (cost(this.pos, p) < 4.8) return p;
    for (const { f } of people) if (cost(this.pos, f.pos) < 0.73) return f.pos;
    return null;
  }

  private choose(from: Vec | null, people: Neighbourhood, rain:number) {
    const i = ++this.moves,
      a = { ...this.pos };
    const choices = this.spots
      .map((p, k) => {
        const d = gap(a, p);
        let score = hash2(this.seed, i, k) * 0.45;
        if (from) score += (gap(p, from) - gap(a, from)) * 1.55 + (p.y > a.y + 0.12 ? 5.8 : 0) - Math.abs(d - 2.63) * 0.48;
        else score += (gap(a, this.home) > 1.3 ? d - gap(p, this.home) * 1.6 : p.y > a.y + 0.12 ? 2.1 : 0) - Math.abs(d - 1.08) * 0.65;
        for (const { f } of people) if (cost(p, f.pos) < 0.67) score -= 5;
        if (!from && crossesDrip(a,p,rain)) score -= 4;
        return { p, score, d };
      })
      .filter(({ d, p }) => d > 0.4 && d < 4.65 && (!from || gap(p, from) > gap(a, from) + 0.31))
      .sort((a, b) => b.score - a.score);
    this.way = null;
    this.lookout = null;
    this.walked = 0;
    for (const { p } of choices) {
      const next = path(this.city, a, p);
      if (!next) continue;
      this.way = next;
      this.wait = next.seconds ? 0.24 : from ? 0.11 : 0.26;
      this.alarm = from ? { ...from } : null;
      break;
    }
    this.mood = 'listen';
    this.due = this.time + 0.68;
  }

  tick(dt: number, hero: Vec, vel: Vec, danger: readonly Vec[], people: Neighbourhood, rain=0) {
    if (dt <= 0) return;
    this.time += dt;
    const t = this.time;
    const alarm = this.threat(hero, vel, danger, people);
    const near = cost(this.pos, hero);
    this.fright = Math.max(alarm ? 1 : 0, this.fright - dt * 0.62);
    this.watch += (Number(near < 6 || !!alarm) - this.watch) * Math.min(1, dt * 5);
    const focus = alarm ?? (near < 6 ? hero : null);
    const yaw = focus ? clamp(angDiff(this.facing, heading(this.pos, focus)), -1.03, 1.03) : 0.27 * Math.sin(t * 0.91);
    this.look += (yaw - this.look) * Math.min(1, dt * 8);
    this.pitch += ((focus ? -0.31 : 0.12 * Math.sin(t * 0.97)) - this.pitch) * Math.min(1, dt * 6);
    this.compress = Math.max(0, this.compress - dt * 5.4);
    this.tuck = 0;
    this.tilt = 0;
    if (alarm && this.inspect < t && (!this.way || (!this.alarm && !this.way.seconds))) {
      this.choose(alarm, people, rain);
      this.inspect = t + 0.61;
    }
    if (!this.way && !alarm && t > this.due) this.choose(null, people, rain);
    const w = this.way;
    let advance = 0,
      turn = 0;
    if (w) {
      const fast = !!this.alarm;
      const remaining = angDiff(this.facing, heading(w.from, w.to));
      const limit = (fast ? 10 : 5.3) * dt;
      turn = clamp(remaining, -limit, limit);
      this.facing += turn;
      this.wait = Math.max(0, this.wait - dt);
      const ready = this.wait === 0 && Math.abs(remaining) < 0.16;
      if (!ready) {
        if (w.seconds) this.compress = smooth(1 - this.wait / 0.24) * 0.82;
      } else {
        this.mood = w.seconds ? 'jump' : fast ? 'bolt' : 'stalk';
        const step = w.seconds ? w.length / w.seconds : fast ? 3.17 : 0.55;
        advance = Math.min(w.length - this.walked, step * dt);
        this.walked += advance;
        const f = this.walked / w.length;
        const p = this.pos;
        p.x = w.from.x + (w.to.x - w.from.x) * f;
        p.z = w.from.z + (w.to.z - w.from.z) * f;
        p.y = w.from.y + (w.to.y - w.from.y) * f + w.arc * f * (1 - f);
        if (w.seconds) {
          this.tuck = Math.sin(f * Math.PI);
          this.tilt = 0.57 * this.tuck * Math.atan2(w.to.y - w.from.y + w.arc * (1 - 2 * f), w.length);
          this.compress = 0;
        }
        if (f >= 1 - 1e-6) {
          Object.assign(p, w.to);
          this.way = null;
          if (w.to.y > w.from.y + 0.15) this.lookout = w.from;
          this.mood = w.seconds ? 'land' : 'listen';
          this.compress = w.seconds ? 1 : fast ? 0.46 : 0;
          this.due = t + (fast ? 3.8 : 2.9) + hash2(this.seed, this.moves, 9) * 4.8;
          this.inspect = t + 0.15;
        }
      }
    } else if (this.lookout && this.compress <= 0) {
      const back = angDiff(this.facing, heading(this.pos, this.lookout));
      turn = clamp(back, -dt * 4.76, dt * 4.76);
      this.facing += turn;
      this.mood = 'listen';
      if (Math.abs(back) < 0.025) this.lookout = null;
    } else if (!alarm && this.due - t > 1.37 && this.compress <= 0) {
      this.mood = 'sit';
    }
    const sitting = !this.way && this.mood === 'sit' && !alarm;
    this.seat += (Number(sitting) - this.seat) * Math.min(1, dt * (sitting ? 4.6 : 14));
    const length = advance + Math.abs(turn) * 0.103;
    const speed = length / dt;
    this.turn += (turn / dt - this.turn) * Math.min(1, dt * 12);
    this.pace += (speed - this.pace) * Math.min(1, dt * 19);
    this.stride += length / (0.295 + 0.235 * smooth((this.pace - 0.8) / 1.8));
  }
}
