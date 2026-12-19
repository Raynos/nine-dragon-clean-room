// A stove on a handcart gets away from the porter at the top of a stair, goes past whoever walks there, down the steps and
// along the street to the wall at its end. A hand on it stops it, or the hook; or nobody does, and it was an ugly stove.
import type { Anchor, Vec } from '../core/hook';
import type { Capsule } from '../core/physics';
import { G_ENEMY, G_PLAYER, G_WORLD } from '../core/physics';
import { angDiff, clamp } from '../core/rng';
import { M } from '../metrics';
import type { LineRef } from '../quests/types';
import type { Game } from './game';
import type { Actor, Cue } from './moments';

type At = readonly [number, number, number];
export interface Runaway {
  kind: 'cart'; id: string; quest: string; step: string;
  /** he loses hold of it when the hero is this near to here (m): by then they look the way it will go */
  from: At; near: number;
  /** its way, the stair in it; how far to its left and right of that there is room (m) */
  way: readonly At[]; room: readonly [number, number];
  /** where a wheel of it goes when it breaks; where he takes it if it does not */
  wheel: readonly At[]; home: At;
  says: LineRef; thanks: LineRef; gone: LineRef; coins: number;
}

/** m/s it is at when he has lost it, the most down a stair, and on the level again, where it gets slower so quickly (1/s) */
const SHOVE = 7.4, STAIR = 9.4, LEVEL = 5.4, SLOWS = 0.22, MOST = 13;
/** a hand from this far off has it, and it stops in so long (s); he has hold of it from so far (m) */
const REACH = 1.55, STOPS = 0.5, HANDLES = 1.5;
/** it goes round whoever is before it, so wide (m) */
const ROUND = 1.9;
/** he runs, says his piece from so near, gets his breath, and pushes it home (m, m/s, s) */
const PUFF = 5.6, NEAR = 7, REST = 5, HOME = 1.5;
const GONE = 55;
const v = (p: At): Vec => ({ x: p[0], y: p[1], z: p[2] }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export class CartRun {
  readonly cast: readonly Actor[];
  state: 'wait' | 'runs' | 'held' | 'broken' | 'home' | 'done' = 'wait';
  readonly cues: Cue[] = [];
  /** the cart: its wheels' middle on the ground, where its nose points, how steep it stands, and how far it has rolled */
  readonly pos: Vec;
  facing = 0;
  steep = 0;
  rolled = 0;
  speed = 0;
  /** s since it broke */
  broke = 0;
  /** the hook has it: from here, for so long still (s) */
  rope = 0;
  private s = 0;
  private side = 0;
  private passed = false;
  private t = 0;
  private said = false;
  private stone: Capsule | null = null;
  private readonly legs: { a: Vec; b: Vec; from: number; long: number }[] = [];
  private readonly long: number;
  private readonly porter: Actor;
  constructor(readonly m: Runaway, private readonly g: Game) {
    let from = 0;
    for (let i = 1; i < m.way.length; i++) { const a = v(m.way[i - 1]), b = v(m.way[i]), long = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); this.legs.push({ a, b, from, long }); from += long; }
    this.long = from;
    this.pos = { ...this.legs[0].a }; this.put();
    const p = { x: this.pos.x - Math.sin(this.facing) * HANDLES, y: this.pos.y, z: this.pos.z - Math.cos(this.facing) * HANDLES };
    this.porter = { who: 'porter', pos: p, facing: this.facing, pace: 0, grounded: true, holds: false, look: null };
    this.cast = [this.porter];
  }
  /** the street keeps out of its way */
  get ball() { const a = this.state === 'runs' ? 2.5 : 0; return this.state === 'home' ? null : { x: this.pos.x + Math.sin(this.facing) * a, y: this.pos.y, z: this.pos.z + Math.cos(this.facing) * a, r: this.state === 'runs' ? 3.5 : 1.8 }; }
  /** what is hooked */
  get chest(): Vec { return { x: this.pos.x, y: this.pos.y + 1.05, z: this.pos.z }; }
  /** what the hook may take of it */
  hold(): Anchor | null { return this.state === 'runs' && this.passed ? { ...this.chest, id: `way-${this.m.id}`, land: this.pos, take: () => { this.rope = 0.5; this.cues.push(['grapple_hit', this.chest]); this.stop(); } } : null; }
  stale(): boolean { return this.state === 'wait'; }
  drop(): void { if (this.stone) this.g.fight.phys.removeCapsule(this.stone); this.stone = null; }
  private put(): void {
    const l = this.legs.find((x) => this.s <= x.from + x.long) ?? this.legs[this.legs.length - 1], k = clamp((this.s - l.from) / l.long, 0, 1), { pos } = this;
    const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, dz = l.b.z - l.a.z, f = Math.hypot(dx, dz);
    pos.x = l.a.x + dx * k - (dz / f) * this.side; pos.y = l.a.y + dy * k; pos.z = l.a.z + dz * k + (dx / f) * this.side;
    const e = this.state === 'wait' ? 1 : 0.2;
    this.facing += angDiff(this.facing, Math.atan2(dx, dz)) * e; this.steep += (Math.atan2(dy, f) - this.steep) * e;
  }
  private stop(): void {
    const { m, g } = this;
    this.state = 'held'; this.t = 0;
    g.log.raise(`caught:${m.id}`); g.earn(m.coins); g.startle(this.pos);
    this.cues.push(['slide', { ...this.pos }], ['hit_metal', { ...this.pos }]);
  }
  tick(): void {
    const { m, g, pos } = this, h = g.fight.hero.pos, off = flat(h, pos), level = Math.abs(h.y - pos.y) < 1.6;
    this.t += M.tick; this.rope = Math.max(0, this.rope - M.tick);
    if (this.state === 'wait') {
      this.porter.look = { x: pos.x, y: pos.y + 1, z: pos.z };
      if (flat(h, v(m.from)) < m.near && Math.abs(h.y - m.from[1]) < 3) { this.state = 'runs'; this.t = 0; g.log.raise(`moment:${m.id}`); g.bark(m.says, true); this.cues.push(['hit_metal', { ...pos }]); g.startle(pos, 2); }
      return;
    }
    if (this.state === 'runs') {
      // where the hero is along its way, and across it
      const fx = Math.sin(this.facing), fz = Math.cos(this.facing), ahead = (h.x - pos.x) * fx + (h.z - pos.z) * fz, across = -(h.x - pos.x) * fz + (h.z - pos.z) * fx + this.side;
      // (who has their back to it is gone past; whoever turns round and stands in its way can have it)
      const { vel, facing } = g.fight.hero, sees = ahead > 0 && off < 12 && Math.abs(angDiff(facing, Math.atan2(pos.x - h.x, pos.z - h.z))) < 0.9;
      this.passed = this.passed || ahead < -0.4 || sees;
      // (and it does go past, however fast they walk)
      const down = -Math.tan(this.steep) > 0.15, to = Math.max(down ? STAIR : this.s < this.legs[0].long ? SHOVE : LEVEL, this.passed ? 0 : Math.min(MOST, vel.x * fx + vel.z * fz + 5.2));
      this.speed += this.speed < to ? Math.min(to - this.speed, 16 * M.tick) : (to - this.speed) * (this.speed > STAIR ? 1.4 : down ? 0 : SLOWS) * M.tick;
      const round = !this.passed && ahead < 9 && Math.abs(across) < ROUND, [lo, hi] = m.room;
      const want = !round ? this.side * 0.98 : across - ROUND >= lo && (across + ROUND > hi || across > 0) ? across - ROUND : Math.min(hi, across + ROUND);
      this.side += clamp(want - this.side, -3.2 * M.tick, 3.2 * M.tick);
      this.s += this.speed * M.tick; this.rolled += this.speed * M.tick; this.put();
      if (this.t > 0.3 && Math.floor(this.t / 0.34) !== Math.floor((this.t - M.tick) / 0.34)) this.cues.push(['cart', { ...pos }]);
      if (this.passed && off < REACH && level) this.stop();
      else if (this.s >= this.long) { this.state = 'broken'; this.t = 0; this.cues.push(['hit_metal', { ...pos }], ['land_heavy', { ...pos }], ['gong', { ...pos }]); g.startle(pos, 3); }
    } else if (this.state === 'held') {
      if (this.speed > 0) { this.speed = Math.max(0, this.speed - (STAIR / STOPS) * M.tick); this.s = Math.min(this.long, this.s + this.speed * M.tick); this.rolled += this.speed * M.tick; this.put(); }
    } else if (this.state === 'broken') this.broke += M.tick;
    // what stands in the street is in the way (not round somebody's feet, though)
    const rests = (this.state === 'held' && !this.speed) || this.state === 'broken';
    if (rests && !this.stone && off > 1.25) this.stone = g.fight.phys.capsule(pos.x, pos.y + 0.9, pos.z, 0.35, 0.55, G_WORLD, G_PLAYER | G_ENEMY);
    if (!rests && this.stone) this.drop();
    this.follow(h);
    if (this.state !== 'runs' && this.said && flat(h, pos) > GONE && flat(h, this.porter.pos) > GONE) this.state = 'done';
  }
  private way: Vec[] | null = null;
  private goal: Vec = { x: 0, y: 0, z: 0 };
  /** over the floor to a point; true when there */
  private walk(to: Vec, pace: number): boolean {
    const a = this.porter, { nav } = this.g;
    if (!this.way || flat(to, this.goal) > 2.5) { this.goal = { ...to }; this.way = nav.path(a.pos, to) ?? [to]; }
    const { way } = this;
    while (way.length > 1 && flat(a.pos, way[0]) < 0.4) way.shift();
    const t = way[0] ?? to, dx = t.x - a.pos.x, dz = t.z - a.pos.z, d = Math.hypot(dx, dz);
    if (way.length <= 1 && d < 0.25) { a.pace = 0; return true; }
    const s = Math.min(d, pace * M.tick), q = { x: a.pos.x + (dx / (d || 1)) * s, y: a.pos.y, z: a.pos.z + (dz / (d || 1)) * s };
    a.pos = { ...q, y: nav.nearest(q, 1.2)?.y ?? a.pos.y }; a.facing += angDiff(a.facing, Math.atan2(dx, dz)) * 0.15; a.pace = pace;
    return false;
  }
  /** after it as well as he can, then whatever there is to say, and home with what there is */
  private follow(h: Vec): void {
    const { porter: a, pos, g, m } = this, face = (p: Vec): void => { a.pace = 0; a.look = { x: p.x, y: p.y + 1.4, z: p.z }; a.facing += angDiff(a.facing, Math.atan2(p.x - a.pos.x, p.z - a.pos.z)) * 0.1; };
    if (this.state === 'home') {
      a.look = null;
      const there = this.walk(v(m.home), HOME), r = this.rolled;
      if (!there) this.rolled = r + HOME * M.tick;
      pos.x = a.pos.x + Math.sin(a.facing) * HANDLES; pos.z = a.pos.z + Math.cos(a.facing) * HANDLES; pos.y = g.nav.nearest(pos, 1)?.y ?? a.pos.y; this.facing = a.facing; this.steep = 0;
      return;
    }
    // (to its handles: behind it)
    const at = { x: pos.x - Math.sin(this.facing) * HANDLES, y: pos.y, z: pos.z - Math.cos(this.facing) * HANDLES };
    a.look = null;
    if (flat(a.pos, at) > (this.state === 'runs' ? 3 : 0.5)) { this.walk(at, PUFF); if (flat(a.pos, pos) > NEAR) return; } else face(this.said && this.state === 'held' ? h : pos);
    if (this.state === 'runs') return;
    if (!this.said) { if (flat(a.pos, pos) < NEAR) { this.said = true; this.t = 0; /* (to nobody, if they have gone on) */ if (flat(h, a.pos) < 30) g.bark(this.state === 'held' ? m.thanks : m.gone); } return; }
    if (this.state === 'held' && this.t > REST && !g.saying) { this.state = 'home'; this.way = null; }
  }
}
