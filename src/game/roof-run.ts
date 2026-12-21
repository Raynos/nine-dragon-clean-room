// The thief a third time, on the roof of the train. He waits on a house by the platform until it stands there, leaps on to it,
// and has the whole way to the next station before him; whoever wants the parcel has to come up. He never strikes: he throws
// what is at hand, goes over their head when they come near, and leaps clear at the next station if they were too slow.
// All he does on the train is reckoned along the train, so it may bend and climb as it likes.
import { fromCar, toCar, type Ride } from '../core/rides';
import type { Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';
import { M } from '../metrics';
import type { LineRef } from '../quests/types';
import type { Game } from './game';
import type { Actor } from './moments';

type At = readonly [number, number, number];
export interface RoofChase {
  kind: 'roof'; id: string; quest: string; step: string;
  /** the platform, and how near the hero is to it when it begins (m) */
  from: At; near: number;
  /** the stations it goes from and to, as the ride calls them */
  stop: string; to: string;
  /** where he sits until the train is in; where the porter stands; where he leaps at the other end, behind something */
  perch: At; porter: At; off: At; home: At;
  says: LineRef; nudge: LineRef; thanks: LineRef;
  /** ... and what the porter says instead when it is the last of all his parcels that came back */
  all: { caught: readonly string[]; thanks: LineRef };
  coins: number;
}

/** he keeps this far from the train's ends (m); runs, and hops over a head, this fast (m/s) */
const IN = 0.9, PACE = 7.2, HOP = 12;
/** he feels a hand from so far (m), and goes over their head so often; the last time he has nowhere left to go */
const FEELS = 3, SLIPS = 2, OVER = 8.5;
/** something flies at whoever is so near (m), so often (s); it takes so long (s), and hits who still stands within so much of where they were (m) */
const THROWS = [4, 22] as const, EVERY = 2.3, FLIES = 0.75, HITS = 0.75;
const REACH = 1.6, GIVE = 4.5, NUDGE = 4, THANKS = 7;
/** from the train's coming in to his leap (s) */
const LEAPS = 0.9;
const v = (p: At): Vec => ({ x: p[0], y: p[1], z: p[2] }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
/** along the train from its middle (m, toward its head), and across it */
interface On { u: number; w: number }

export class RoofRun {
  readonly ball = null;
  readonly thief: Actor;
  readonly porter: Actor;
  state: 'wait' | 'perch' | 'run' | 'leap' | 'off' | 'done' = 'wait';
  caught = false;
  given = false;
  away = false;
  /** what he threw, on its way */
  thrown: Vec | null = null;
  /** it hit: how often */
  hits = 0;
  private readonly r: Ride;
  private readonly from: number;
  private readonly goal: number;
  private readonly top: number;
  private readonly half: number;
  private on: On = { u: 0, w: 0 };
  /** a hop: from here to there, so far along it. On the train, or (null) over the world */
  private hop: { a: Vec; b: Vec | On; k: number; secs: number; up: number; then: () => void } | null = null;
  private slips = 0;
  private t = 0;
  private stood = 0;
  private cool = 1.2;
  private shot: { at: On; from: Vec; k: number } | null = null;
  private nudged = false;
  private porterIn: On | null = null;
  private rest = 0;

  constructor(readonly m: RoofChase, private readonly g: Game, rides: { rides: readonly Ride[] }) {
    this.r = rides.rides.find((r) => r.spec.kind === 'rail' && r.spec.stops.some((s) => s.id === m.to))!;
    const { car, stops, cars = 1, pitch = 0 } = this.r.spec, look = { x: 0, y: 0, z: 0 };
    this.from = stops.findIndex((s) => s.id === m.stop); this.goal = stops.findIndex((s) => s.id === m.to);
    this.top = car.lid!.y + car.lid!.hy; this.half = (cars * pitch) / 2 - IN;
    this.thief = { who: 'magpie', pos: v(m.perch), facing: 0, pace: 0, grounded: true, holds: true, look };
    this.porter = { who: 'porter', pos: g.nav.nearest(v(m.porter), 2) ?? v(m.porter), facing: 0, pace: 0, grounded: true, holds: false, look };
  }
  get cast(): readonly Actor[] { return this.away ? [this.porter] : [this.thief, this.porter]; }
  /** the train may go with the hero on its roof */
  get goes(): boolean { return this.r.at === this.from && (this.state === 'run' || this.state === 'leap'); }
  stale(): boolean { return this.state === 'wait'; }
  drop(): void {}

  // ---- along the train
  private mid(i: number): number { const { cars = 1, pitch = 0 } = this.r.spec; return ((cars - 1) / 2 - i) * pitch; }
  private carOf(u: number): number { return this.r.cars.map((_, k) => k).reduce((a, b) => (Math.abs(u - this.mid(b)) < Math.abs(u - this.mid(a)) ? b : a)); }
  private world(o: On, up = this.top): Vec {
    const i = this.carOf(o.u);
    return fromCar(this.r.cars[i].pose, { x: o.w, y: up, z: o.u - this.mid(i) });
  }
  /** where the hero is on it, if they are on its roof */
  private hero(): On | null {
    const { r, g } = this;
    if (!r.onTop) return null;
    const l = toCar(r.cars[r.aboard!].pose, g.fight.hero.pos);
    return { u: l.z + this.mid(r.aboard!), w: l.x };
  }

  private go(b: Vec | On, up: number, pace: number, then: () => void): void {
    const a = { ...this.thief.pos }, e = 'u' in b ? this.world(b) : b;
    this.state = 'leap'; this.thief.grounded = false;
    this.hop = { a, b, k: 0, secs: Math.max(0.55, Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z) / pace), up, then };
  }
  private fly(): void {
    const h = this.hop!, { thief } = this, k = (h.k = Math.min(1, h.k + M.tick / h.secs)), b = 'u' in h.b ? this.world(h.b) : h.b;
    // (from where he left the roof, as it has gone on since)
    const was = thief.pos;
    thief.pos = { x: h.a.x + (b.x - h.a.x) * k, y: h.a.y + (b.y - h.a.y) * k + h.up * 4 * k * (1 - k), z: h.a.z + (b.z - h.a.z) * k };
    if (Math.hypot(thief.pos.x - was.x, thief.pos.z - was.z) > 1e-3) thief.facing += angDiff(thief.facing, Math.atan2(b.x - h.a.x, b.z - h.a.z)) * 0.3;
    thief.pace = PACE;
    if (k >= 1) { thief.grounded = true; if ('u' in h.b) this.on = { ...h.b }; this.hop = null; h.then(); }
  }
  /** what moves with the train while he is in the air over it */
  private carry(): void {
    const { hop, r } = this;
    if (!hop || !('u' in hop.b) || r.at !== null) return;
    const c = r.cars[1] ?? r.cars[0];
    hop.a.x += c.pose.x - c.prev.x; hop.a.y += c.pose.y - c.prev.y; hop.a.z += c.pose.z - c.prev.z;
  }

  tick(): void {
    const { m, g, r, thief } = this, h = g.fight.hero.pos, seen = { x: h.x, y: h.y + 1.5, z: h.z };
    this.t += M.tick;
    thief.look = seen;
    if (this.state === 'wait') {
      thief.facing = Math.atan2(h.x - thief.pos.x, h.z - thief.pos.z);
      if (flat(h, v(m.from)) < m.near && Math.abs(h.y - m.from[1]) < 6) { this.state = 'perch'; this.t = 0; g.log.raise(`moment:${m.id}`); g.bark(m.says, true); }
    } else if (this.state === 'perch') {
      thief.facing += angDiff(thief.facing, Math.atan2(h.x - thief.pos.x, h.z - thief.pos.z)) * 0.1;
      this.stood = r.at === this.from ? this.stood + M.tick : 0;
      // (from his house on to the near end of it, when it stands)
      if (this.stood > LEAPS) { const u = this.near(); this.go({ u, w: 0 }, 2.2, HOP, () => { this.state = 'run'; g.startle(thief.pos); }); }
      else if (flat(h, v(m.from)) > 70) this.state = 'done';
    } else if (this.state === 'run') this.run(seen);
    if (this.state === 'leap') { this.carry(); this.fly(); }
    if (this.state === 'off') this.away = true;
    thief.on = this.state === 'run' || (this.hop && 'u' in this.hop.b && r.onTop) ? r.cars[this.carOf(this.on.u)] : null;
    this.fling();
    if (!this.nudged && this.state !== 'wait' && this.t > NUDGE && !g.saying && !r.onTop && h.y < m.from[1] + 3 && r.at === this.from) { this.nudged = true; g.bark(m.nudge); }
    this.wait();
    this.follow(h);
    this.porter.on = this.porterIn && r.cars[this.carOf(this.porterIn.u)];
    if (this.away && (this.given || !this.caught) && flat(h, this.porter.pos) > 55) this.state = 'done';
    // (it went without them: he is gone with it)
    if (this.state !== 'wait' && this.state !== 'perch' && !this.out && r.aboard === null && r.at === null && r.cars.every((c) => flat(c.pose, h) > 70)) this.state = 'done';
  }
  /** the end of the train his house is at */
  private near(): number { const p = v(this.m.perch); return [-this.half, this.half].reduce((a, b) => (flat(this.world({ u: b, w: 0 }), p) < flat(this.world({ u: a, w: 0 }), p) ? b : a)); }

  private run(seen: Vec): void {
    const { m, g, r, thief, on } = this, h = this.hero(), last = r.to === this.goal && r.eta(this.goal) < 2.2 || r.at === this.goal;
    if (last) { this.go(v(m.off), 2.6, 15, () => { this.state = 'off'; }); return; }
    let want = on.u;
    // (with nothing left to run for he keeps the length of the train between them)
    if (h && this.caught) want = h.u > on.u ? -this.half : this.half;
    if (h && !this.caught) {
      const off = Math.abs(h.u - on.u);
      if (off < FEELS && this.slips < SLIPS) {
        // over their head, and to the longer half of the roof
        this.slips++;
        const s = h.u > on.u ? 1 : -1;
        this.go({ u: clamp(h.u + s * OVER, -this.half, this.half), w: 0 }, 2.3, HOP, () => { this.state = 'run'; });
        return;
      }
      want = h.u > on.u ? -this.half : this.half;
    }
    const step = clamp(want - on.u, -PACE * M.tick, PACE * M.tick);
    on.u += step; on.w *= 0.9;
    thief.pos = this.world(on); thief.pace = Math.abs(step) > 1e-4 ? PACE : 0;
    const along = this.world({ u: on.u + (step >= 0 ? 1 : -1), w: 0 }), to = thief.pace ? Math.atan2(along.x - thief.pos.x, along.z - thief.pos.z) : Math.atan2(seen.x - thief.pos.x, seen.z - thief.pos.z);
    thief.facing += angDiff(thief.facing, to) * 0.2;
    if (!this.caught && this.reached()) {
      this.caught = true; thief.holds = false; g.log.raise(`caught:${m.id}`); g.say('You have the parcel. The porter is on the train', 5);
      // (and out of the corner, over their head, a last time)
      if (h && Math.abs(h.u - on.u) < FEELS) { const s = Math.abs(h.u - this.half) > Math.abs(h.u + this.half) ? 1 : -1; if ((on.u - h.u) * s < 0) this.go({ u: clamp(h.u + s * OVER, -this.half, this.half), w: 0 }, 2.3, HOP, () => { this.state = 'run'; }); }
    }
    // something for whoever comes after him
    if (h && !this.caught && !this.shot && (this.cool -= M.tick) <= 0 && Math.abs(h.u - on.u) > THROWS[0] && Math.abs(h.u - on.u) < THROWS[1]) { this.cool = EVERY; this.shot = { at: { ...h }, from: { ...thief.pos, y: thief.pos.y + 1.6 }, k: 0 }; }
  }
  /** it comes down where they were when he threw it: whoever moves is not there any more */
  private fling(): void {
    const s = this.shot, { r, g } = this;
    if (!s) { this.thrown = null; return; }
    s.k += M.tick / FLIES;
    if (r.at === null) { const c = r.cars[1] ?? r.cars[0]; s.from.x += c.pose.x - c.prev.x; s.from.y += c.pose.y - c.prev.y; s.from.z += c.pose.z - c.prev.z; }
    const b = this.world(s.at, this.top + 1), k = Math.min(1, s.k);
    this.thrown = { x: s.from.x + (b.x - s.from.x) * k, y: s.from.y + (b.y - s.from.y) * k + 1.1 * 4 * k * (1 - k), z: s.from.z + (b.z - s.from.z) * k };
    if (s.k < 1) return;
    const h = this.hero();
    if (h && g.fight.hero.grounded && g.fight.hero.dodging < 0 && Math.hypot(h.u - s.at.u, h.w - s.at.w) < HITS) { this.hits++; g.fight.hero.stumble(); }
    this.shot = null; this.thrown = null;
  }
  /** the driver sees somebody on the platform's roof, and lets them step down; and goes when they have */
  private wait(): void {
    const { r, g, m } = this, h = g.fight.hero.pos;
    if (r.at !== this.from || this.state === 'wait') return;
    // (nor does it go without the porter, whose parcel it is)
    if (this.state !== 'perch' && !this.porterIn && this.stood < 20) { this.stood += M.tick; r.dwell({ least: 0.6 }); }
    else if (r.onTop) r.dwell(this.state === 'run' ? { most: 0.4 } : { least: 1 });
    else if (h.y > m.from[1] + 3 && flat(h, v(m.from)) < 30) r.dwell({ least: 3 });
  }
  /** a hand, a blade, or a bolt: he lets go of it, and that is all that happens to him */
  private reached(): boolean {
    const { thief, g } = this, { hero, fighter, shots } = g.fight, h = hero.pos, off = flat(h, thief.pos);
    if (Math.abs(h.y - thief.pos.y) < 1.4 && (off < REACH || (fighter.act && off < fighter.act.move.reach + 0.4 && Math.abs(angDiff(hero.facing, Math.atan2(thief.pos.x - h.x, thief.pos.z - h.z))) < 0.9))) return true;
    return shots.live.some((s) => s.by === 'hero' && Math.hypot(s.p.x - thief.pos.x, s.p.y - thief.pos.y - 1, s.p.z - thief.pos.z) < 0.9);
  }

  /** the porter gets in by the door, rides along, and gets out again at the other end */
  private follow(h: Vec): void {
    const { porter, g, m, r, thief } = this, face = (p: Vec, k = 0.1): void => { porter.pace = 0; porter.look = { x: p.x, y: p.y + 1.5, z: p.z }; porter.facing += angDiff(porter.facing, Math.atan2(p.x - porter.pos.x, p.z - porter.pos.z)) * k; };
    const car = Math.min(1, r.cars.length - 1), seat: On = { u: this.mid(car) + 2.6, w: 0.5 }, door = (i: number): Vec => fromCar(r.cars[car].pose, { x: (r.spec.stops[i].doors?.[0] === 1 ? -1 : 1) * 2.6, y: 0, z: 0 });
    const to = (p: Vec, pace = 4.2): boolean => {
      const dx = p.x - porter.pos.x, dz = p.z - porter.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, pace * M.tick);
      if (d < 0.12) { porter.pace = 0; return true; }
      porter.pos = { x: porter.pos.x + (dx / d) * s, y: porter.pos.y + (p.y - porter.pos.y) * Math.min(1, s / d), z: porter.pos.z + (dz / d) * s };
      porter.facing += angDiff(porter.facing, Math.atan2(dx, dz)) * 0.2; porter.pace = pace; porter.look = null;
      return false;
    };
    if (this.porterIn) {
      // in it
      if (r.at !== this.goal) { porter.pos = this.world(this.porterIn, 0.02); face(h); return; }
      if (to(door(this.goal))) { this.porterIn = null; this.out = true; }
      return;
    }
    if (!this.out) {
      if (this.state === 'wait' || this.state === 'perch' || r.at !== this.from) return face(thief.pos);
      // (he is at the door before he is in)
      const d = door(this.from), s = this.world(seat, 0.02);
      if (!this.atDoor) { this.atDoor = to(d); return; }
      if (to(s)) this.porterIn = seat;
      return;
    }
    if (this.given || !this.caught) {
      if ((this.rest += M.tick) > THANKS) to(v(m.home), 1.5); else face(h);
      return;
    }
    if (flat(h, porter.pos) < GIVE && Math.abs(h.y - porter.pos.y) < 1.5) {
      this.given = true; porter.holds = true;
      g.earn(m.coins); g.bark(m.all.caught.every((f) => g.log.flag(f)) ? m.all.thanks : m.thanks);
    }
    face(h);
  }
  private atDoor = false;
  private out = false;
}
