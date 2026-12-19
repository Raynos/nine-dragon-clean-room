// The square gets ready: a lion dances under a cabbage that hangs from a pole, and cannot reach it. Whoever comes by may go by; or
// take it down with the hook, a bolt or a good jump, and the lion has it. The drum goes on until the lift falls.
import type { Anchor, Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import { M } from '../metrics';
import type { LineRef } from '../quests/types';
import type { Game } from './game';
import { roomFor, type Actor, type Cue } from './moments';

type At = readonly [number, number, number];
export interface LionDance {
  kind: 'lion'; id: string; quest: string; step: string; /** it is there already in these */ also: readonly string[];
  /** the middle of the ring; how near the hero is when somebody speaks of it (m) */
  from: At; near: number;
  ring: number; watchers: number;
  /** the pole's foot, and how high over the floor the cabbage hangs (m) */
  pole: At; high: number;
  /** the scene in which it is all over, and where they look then */
  ends: string; up: At;
  says: LineRef; after: LineRef; coins: number;
}
/** a hand from this far off has it (m); it flies to the lion in so long (s); they cheer for so long (s) */
const HAND = 1.5, FLIES = 0.55, CHEERS = 7;
const GONE = 85;
/** half the gap in the ring (rad) */
const GAP = 0.62;
/** the drum: struck so many times in a row, s apart, and again after so long */
const BEAT = [0, 0.5, 1, 1.25, 1.5] as const, BAR = 2;
const v = (p: At): Vec => ({ x: p[0], y: p[1], z: p[2] }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export class LionRun {
  readonly cast: readonly Actor[];
  /** it dances; it has been fed; everybody looks up */
  state: 'dance' | 'fed' | 'hush' | 'done' = 'dance';
  readonly cues: Cue[] = [];
  readonly at: Vec;
  readonly greens: Vec;
  /** where the drum stands */
  readonly drum: Vec & { face: number };
  /** s since it came down, or null; and where the rope that took it ends, for so long still */
  down: number | null = null;
  rope = 0;
  private readonly spots: readonly Vec[];
  private t = 0;
  private said = false;
  private spoke = false;
  constructor(readonly m: LionDance, private readonly g: Game) {
    const { nav } = g, c = (this.at = nav.nearest(v(m.from), 2) ?? v(m.from));
    this.greens = { x: c.x, y: c.y + m.high, z: c.z };
    const n = m.watchers, foot = Math.atan2(m.pole[0] - c.x, m.pole[2] - c.z);
    this.cast = Array.from({ length: n }, (_, i): Actor => {
      // (the drum beside the pole, nobody before either of them, and a gap across from it: who comes along the way sees the lion)
      const one = Math.PI - GAP - 0.75, two = Math.PI - GAP - 0.45, n1 = Math.floor(((n - 1) * one) / (one + two)), far = i > n1, u = (i - 1 - (far ? n1 : 0) + 0.5 + 0.15 * Math.sin(i * 5.1)) / (far ? n - 1 - n1 : n1);
      const a = i ? foot + (far ? Math.PI + GAP + u * two : 0.75 + u * one) : foot + 0.38, r = i ? m.ring + 0.3 * Math.sin(i * 3.7) : m.ring - 0.2, q = { x: c.x + Math.sin(a) * r, y: c.y, z: c.z + Math.cos(a) * r }, p = nav.nearest(q, 1.2) ?? q, k = i * 11 + 5;
      return { who: i === 1 ? 'onlooker' : `ring${20 + i}`, pos: p, facing: Math.atan2(c.x - p.x, c.z - p.z), pace: 0, grounded: true, holds: false, look: null, job: i ? (i % 3 === 1 ? undefined : 'watch') : 'drum', sex: k % 2, age: i % 5 === 3 ? 9 : 18 + ((k * 13) % 50) };
    });
    this.spots = this.cast.map((a) => a.pos);
    const d = this.cast[0];
    this.drum = { x: d.pos.x + Math.sin(d.facing) * 0.62, y: d.pos.y, z: d.pos.z + Math.cos(d.facing) * 0.62, face: d.facing };
  }
  get ball() { return { ...this.at, r: this.m.ring + 1.2 }; }
  hold(): Anchor | null { return this.state === 'dance' ? { ...this.greens, id: `way-${this.m.id}`, land: this.at, take: () => { this.rope = 0.3; this.cues.push(['grapple_hit', this.greens]); this.take(); } } : null; }
  stale(): boolean { return false; }
  drop(): void {}
  private take(): void {
    const { m, g } = this;
    this.state = 'fed'; this.down = 0; this.said = true;
    g.log.raise(`moment:${m.id}`); g.log.raise(`caught:${m.id}`);
    this.cues.push(['pickup', this.greens]);
  }
  tick(): void {
    const { m, g, at, greens } = this, { hero, shots } = g.fight, h = hero.pos, off = flat(h, at), was = this.t;
    this.t += M.tick; this.rope = Math.max(0, this.rope - M.tick);
    const up = g.box?.scene === m.ends;
    if (up && this.state !== 'hush') this.state = 'hush';
    if (this.state !== 'hush') for (const b of BEAT) if (Math.floor((this.t - b) / BAR) !== Math.floor((was - b) / BAR)) this.cues.push(['drum', this.drum]);
    if (!this.said && off < m.near && Math.abs(h.y - at.y) < 6 && !g.speaking && !g.fight.fighting) { this.said = true; g.log.raise(`moment:${m.id}`); g.bark(m.says); }
    if (this.state === 'dance' && (Math.hypot(h.x - greens.x, h.y + 1 - greens.y, h.z - greens.z) < HAND || shots.live.some((s) => s.by === 'hero' && Math.hypot(s.p.x - greens.x, s.p.y - greens.y, s.p.z - greens.z) < 0.9))) this.take();
    if (this.down !== null) {
      const d = this.down; this.down += M.tick;
      // (it has it: the leaves fly, the crackers go off, and they pay up)
      if (d < FLIES && this.down >= FLIES) { g.earn(m.coins); g.startle(at, 3); this.cues.push(['crackers', { ...at, y: at.y + 1 }]); }
      if (!this.spoke && this.down > 1.6) { this.spoke = true; g.bark(m.after); }
    }
    const cheers = this.down !== null && this.down > FLIES && this.down < CHEERS, lift = this.state === 'hush' ? v(m.up) : null;
    this.cast.forEach((a, i) => {
      const to = lift ?? at, p = i ? roomFor(g, this.spots[i]) : a.pos, dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, 2.6 * M.tick);
      if (d > 0.05) a.pos = { x: a.pos.x + (dx / d) * s, y: p.y, z: a.pos.z + (dz / d) * s };
      a.look = lift ? lift : this.state === 'dance' && i % 2 ? greens : { x: at.x, y: at.y + 1.3, z: at.z };
      a.facing += angDiff(a.facing, Math.atan2(to.x - a.pos.x, to.z - a.pos.z)) * 0.06;
      a.job = this.state === 'hush' ? undefined : !i ? 'drum' : cheers ? 'cheer' : i % 3 === 1 ? undefined : 'watch';
    });
    if (off > GONE) this.state = 'done';
  }
}
/** it has been in the lion's mouth from then on (s) */
export const EATEN = FLIES;
