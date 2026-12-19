// Things that happen on the way and are nobody's quest: miss one and nothing is lost. One list; each is a place, when
// it begins, who is in it and what ends it. They know nothing of the screen: play/… draws whom they name.
import type { Vec } from '../core/hook';
import { angDiff, TAU } from '../core/rng';
import { M } from '../metrics';
import type { LineRef } from '../quests/types';
import type { Foe } from '../foes/foe';
import type { Passer } from '../town/game';
import type { Game } from './game';
import { drawn, type Car, type Rides } from '../core/rides';
import type { SfxId } from '../audio/types';
import type { Anchor } from '../core/hook';
import type { Job } from '../town/jobs';
import { CartRun, type Runaway } from './cart-run';
import { LionRun, type LionDance } from './lion-run';
import { RoofRun, type RoofChase } from './roof-run';

type At = readonly [number, number, number];
/** a thief with a porter's parcel: run him down (a touch does it, or a blow, or a bolt), or let him go */
export interface Chase {
  kind: 'chase'; id: string;
  /** only while this is the step of the quest */
  quest: string; step: string;
  /** it begins when the hero is this near to a point (m) */
  from: At; near: number;
  porter: At;
  /** where he goes when it is over, at a walk */
  home: At;
  /** where the thief is at first, and his way; from `round` on he goes round and round it until he has had enough */
  way: readonly At[]; round?: number;
  /** where he drops from on to the porter, whose parcel it still is; none: he has it already */
  drops?: At;
  /** m/s, slower than a hero who sprints */
  pace: number;
  /** He feels a hand coming, and is over their head: to where, and where he runs from there. At the end of that he stands
   *  and looks back until they come; after the last of these he goes his round again, and a hand gets him */
  slips?: readonly { to: At; then: readonly At[] }[];
  /** he is off after this long (s), by a leap to here */
  secs: number; off: At;
  says: LineRef; /** to somebody still standing below after a while */ nudge?: LineRef; thanks: LineRef; coins: number;
}
/** two of them fight in a ring of people. Go by, or step in: then it is about you, and one of them means it */
export interface Duel {
  kind: 'duel'; id: string; quest: string; step: string;
  /** the middle of the ring, and how near the hero is when somebody in it speaks (m) */
  from: At; near: number;
  /** how wide the ring stands, and how many */
  ring: number; watchers: number;
  level: number;
  /** the ring's word, on whoever comes by; and a fighter's, on whoever steps in */
  says: LineRef; dares: LineRef; coins: number;
}
/** somebody who remembers: they stand there with it and call across to the hero, once */
export interface Greet { kind: 'greet'; id: string; quest: string; step: string; from: At; near: number; /** only if all of this has been */ if: readonly string[]; says: LineRef }
export type Moment = Chase | Duel | RoofChase | Greet | Runaway | LionDance;
/** something is heard, from there */
export type Cue = readonly [SfxId | 'drum' | 'cart', Vec];

export const MOMENTS: readonly Moment[] = [
  {
    // between Auntie Seven's stall and the broken clock, a step off the straight way
    kind: 'duel', id: 'carp-duel', quest: 'covered-road', step: 'Go to the broken clock tower', from: [53, 262, -23.5], near: 15,
    ring: 4.6, watchers: 11, level: 1, says: 'onlooker.noodles', dares: 'boy.private', coins: 12,
  },
  {
    kind: 'chase', id: 'parcel-road', quest: 'covered-road', step: 'Follow the road to the big gate', from: [163, 258, 0], near: 8,
    // (on the right, clear of the mark, and after Ma's announcement)
    porter: [148, 259.1, -3.4], home: [60, 262, 12], drops: [149, 263.6, -7.4], way: [[147, 259.1, -2.4], [128, 260.5, -3.6], [108, 261.8, -4], [70, 262, 12], [24, 262, 24]],
    pace: 8.3, secs: 40, off: [1, 269, 24], says: 'porter.stop-him', thanks: 'porter.thanks', coins: 15,
  },
  {
    kind: 'chase', id: 'parcel-roofs', quest: 'doors-that-stick', step: 'Follow Train Street to the tower', from: [34, 262, -52], near: 12,
    // (at the very edge, far enough up the street to be in an upright picture)
    porter: [34.6, 262, -65], home: [40, 262, 20], way: [[38.4, 266.2, -69], [38.4, 266.2, -75], [42, 266.2, -79], [49, 266.2, -79], [49, 266.2, -85], [42, 266.2, -85]], round: 2,
    pace: 7.4, secs: 45, off: [45, 262, -100], says: 'porter.up-there', nudge: 'porter.hook', thanks: 'porter.thanks', coins: 25,
    // (all of it on the one roof: the strip along the street, and the yard behind it)
    slips: [{ to: [40, 266.2, -73], then: [[40, 266.2, -53]] }, { to: [40, 266.2, -64], then: [] }],
  },
  {
    // from the houses at the platform's north end on to the train, and all the way down to Eighteen Steps
    kind: 'roof', id: 'parcel-train', quest: 'the-nineteenth-step', step: 'Take the train to Eighteen Steps', from: [-146, 274, 30], near: 16,
    stop: 'West Market', to: 'Eighteen Steps', perch: [-144.2, 281.2, 7.6], porter: [-145.4, 274, 24], off: [-40, 270.3, 234.4], home: [-30, 265, 238.6],
    says: 'porter.magpie', nudge: 'porter.hook', thanks: 'porter.thanks', all: { caught: ['parcel-road', 'parcel-roofs', 'parcel-train'].map((id) => `caught:${id}`), thanks: 'porter.all' }, coins: 40,
  },
  {
    // "208. Two beds, one stove": down Chalk Street ahead of whoever has read it
    kind: 'cart', id: 'runaway-stove', quest: 'weighing-the-kitchen', step: 'Follow the chalk numbers down the street', from: [-113, 194, 56.6], near: 4.8,
    way: [[-110, 194, 66.5], [-110.6, 194, 56], [-112, 187, 42], [-113, 187, 33], [-110, 187, 19.6]], room: [-1.6, 4.6],
    wheel: [[-110, 187, 19.4], [-112.6, 187, 16.4], [-113, 187, 4], [-112.4, 187, -6]], home: [-119, 187, -20],
    says: 'porter.stove', thanks: 'porter.stove-held', gone: 'porter.stove-gone', coins: 30,
  },
  {
    // between the station and the tea stall, under the rail the line is hung from
    kind: 'lion', id: 'lion-cabbage', quest: 'everyone-looks-up', step: 'Say hello to Auntie Seven', also: ['Take the train home to the square', 'Hang the line over the rim'],
    from: [47, 262, -29.4], near: 17, ring: 4.4, watchers: 13, pole: [47, 262, -23.4], high: 5.6, ends: 'lift-sticks', up: [56.5, 273, -62.8],
    says: 'onlooker.reach', after: 'onlooker.helped', coins: 30,
  },
  {
    // beside the way to Auntie Seven, on the last day
    kind: 'greet', id: 'parcel-friend', quest: 'everyone-looks-up', step: 'Say hello to Auntie Seven', from: [70, 262, -20], near: 16,
    if: ['parcel-road', 'parcel-roofs', 'parcel-train'].map((id) => `caught:${id}`), says: 'porter.remembers',
  },
];
/** kept in the save beside the quests' own flags: it has been, and he was caught */
export const wasOn = (id: string): string => `moment:${id}`, wasCaught = (id: string): string => `caught:${id}`;
export const MOMENT_FLAGS: readonly string[] = MOMENTS.flatMap((m) => [wasOn(m.id), wasCaught(m.id)]);

/** how near a hand has to be (m), and how near the porter has to be to be given it back */
const REACH = 1.5, GIVE = 4.5;
const GIVE_IT = 'You have the parcel. Give it back to the porter';
/** the porter runs at this (m/s); a leap of his takes this long (s) */
const PUFF = 4.4, LEAP = 0.9;
/** he says his thanks, or gets his breath back, for so long (s); then he walks home (m/s) */
const THANKS = 7, HOME = 1.5;
/** he feels a hand from this far (m); hops this fast (m/s) */
const FEELS = 3.1, HOP = 13;
/** from one slip to the next he runs as fast as they can */
const DASH = 9.6;
/** they are there from this far off (m), so that nobody sees them come out of nothing */
const THERE = 75;
/** ... and how long he lets them stand there before he asks (s) */
const NUDGE = 5;
/** over this far off (m) a moment that is done has nobody in it any more */
const GONE = 55;
/** the ring: step this near to the middle and you are in it; in a fight it stands back by so much; a duel nobody looks at is over this far off (m) */
const INSIDE = 2.7, BACK = 1.6, LEFT = 85;
/** from "now it's about you" to the first blow may be asked for (s) */
const DARE = 1.6;
/** the ring makes room for whoever comes through it, and for the eye behind them, so far each side (m) */
const ROOM = 1.5, EYE = 5;

export interface Actor { who: 'magpie' | 'porter' | 'onlooker' | `ring${number}`; pos: Vec; facing: number; pace: number; grounded: boolean; /** under one arm */ holds: boolean; /** the car they are carried by: they are drawn where it is drawn */ on?: Car | null; look: Vec | null; /** one of the ring */ age?: number; sex?: number; claps?: boolean; job?: Job }
const v = (p: At): Vec => ({ x: p[0], y: p[1], z: p[2] }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

/** where somebody stands who makes room for the hero, and for the eye behind them */
export function roomFor(g: Game, to: Vec): Vec {
  const h = g.fight.hero.pos, { yaw } = g.fight.look, bx = Math.sin(yaw), bz = Math.cos(yaw), along = Math.max(0, Math.min(EYE, (to.x - h.x) * bx + (to.z - h.z) * bz));
  const sx = to.x - h.x - bx * along, sz = to.z - h.z - bz * along, near = Math.hypot(sx, sz);
  if (near >= ROOM) return to;
  const k = (ROOM - near) / (near || 1);
  return g.nav.nearest({ x: to.x + (near ? sx : bz) * k, y: to.y, z: to.z + (near ? sz : -bx) * k }, 0.5) ?? to;
}

class ChaseRun {
  get cast(): readonly Actor[] { return this.away ? [this.porter] : [this.thief, this.porter]; }
  /** he has leapt out of sight (a moment's `off` is behind something) */
  away = false;
  readonly ball = null;
  /** nobody has seen it yet and its time is over */
  stale(): boolean { return this.state === 'wait'; }
  drop(): void {}
  readonly thief: Actor;
  readonly porter: Actor;
  /** run: with the parcel or after it; off: away without stopping; done: nobody here */
  state: 'wait' | 'run' | 'leap' | 'off' | 'done' = 'wait';
  caught = false;
  given = false;
  private k = 1;
  /** where the leap he is in ends */
  private to: Vec;
  private t = 0;
  private from: Vec = { x: 0, y: 0, z: 0 };
  private leapT = 0;
  private slips = 0;
  private way: readonly At[];
  private round: number | undefined;
  /** he is hopping, not leaving */
  private hop = false;
  constructor(readonly m: Chase, private readonly g: Game) {
    this.thief = { who: 'magpie', pos: v(m.drops ?? m.way[0]), facing: 0, pace: 0, grounded: true, holds: !m.drops, look: null };
    this.to = v(m.off); this.way = m.way; this.round = m.round;
    this.porter = { who: 'porter', pos: g.nav.nearest(v(m.porter), 2) ?? v(m.porter), facing: 0, pace: 0, grounded: true, holds: !!m.drops, look: null };
  }
  private rest = 0;
  private shout(): void { this.g.bark(this.m.says, true); }
  private nudged = false;
  /** over the floor and round what stands on it to a point; true when there. The way is looked for again only for a new point */
  private readonly ways = new Map<Actor, { to: Vec; left: Vec[] }>();
  private walk(a: Actor, goal: Vec, pace: number): boolean {
    let w = this.ways.get(a);
    if (!w || Math.hypot(w.to.x - goal.x, w.to.y - goal.y, w.to.z - goal.z) > 2.5) this.ways.set(a, (w = { to: goal, left: this.g.nav.path(a.pos, goal) ?? [goal] }));
    while (w.left.length > 1 && this.step(a, w.left[0], pace)) w.left.shift();
    return w.left.length <= 1 && this.step(a, goal, pace);
  }
  private step(a: Actor, to: Vec, pace: number): boolean {
    const dx = to.x - a.pos.x, dz = to.z - a.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, pace * M.tick);
    if (d < 0.15) { a.pace = 0; return true; }
    const q = { x: a.pos.x + (dx / d) * s, y: a.pos.y, z: a.pos.z + (dz / d) * s };
    a.pos = { ...q, y: this.g.nav.nearest(q, 1.2)?.y ?? a.pos.y };
    a.facing += angDiff(a.facing, Math.atan2(dx, dz)) * 0.2;
    a.pace = pace;
    return d - s < 0.15;
  }
  private begin(): void {
    const { m, g } = this;
    g.log.raise(wasOn(m.id)); this.t = 0;
    if (m.drops) { this.to = v(m.way[0]); this.leap(); } else { this.state = 'run'; this.shout(); }
  }
  /** out from under a hand, and on from there */
  private slip(): void {
    const { to, then } = this.m.slips![this.slips++], { way, round = 1 } = this.m, more = this.slips < this.m.slips!.length;
    this.way = more ? then : [...then, ...way.slice(round)]; this.round = more ? undefined : then.length; this.k = 0;
    this.hop = true; this.to = v(to);
    this.ways.delete(this.thief);
    this.leap();
  }
  private leap(): void { this.state = 'leap'; this.leapT = 0; this.from = { ...this.thief.pos }; this.thief.grounded = false; }

  tick(): void {
    const { m, g, thief, porter } = this, h = g.fight.hero.pos;
    this.t += M.tick;
    thief.look = porter.look = null;
    if (this.state === 'wait') {
      for (const a of [thief, porter]) { const at = a === thief && m.drops ? porter.pos : h; a.facing = Math.atan2(at.x - a.pos.x, at.z - a.pos.z); a.look = { x: at.x, y: at.y + 1.5, z: at.z }; }
      if (flat(h, v(m.from)) < m.near && Math.abs(h.y - m.from[1]) < 4) this.begin();
      return;
    }
    if (this.state === 'run') {
      const more = this.slips < (m.slips?.length ?? 0), end = this.k >= this.way.length, last = end && !more, off = Math.hypot(h.x - thief.pos.x, h.y - thief.pos.y, h.z - thief.pos.z);
      // he plays with whoever cannot reach him: stands at the edge and looks down at them until they come up
      const waits = !m.drops && !this.slips && this.k === 2 && Math.abs(h.y - thief.pos.y) > 1.5;
      if (last) this.leap();
      else if (more && off < FEELS && Math.abs(h.y - thief.pos.y) < 1.3) { this.slip(); return; }
      else if (end) { thief.pace = 0; thief.look = { x: h.x, y: h.y + 1.5, z: h.z }; thief.facing += angDiff(thief.facing, Math.atan2(h.x - thief.pos.x, h.z - thief.pos.z)) * 0.2; }
      else if (waits) { thief.pace = 0; thief.look = { x: h.x, y: h.y + 1.5, z: h.z }; thief.facing += angDiff(thief.facing, Math.atan2(h.x - thief.pos.x, h.z - thief.pos.z)) * 0.1; }
      else if (this.walk(thief, v(this.way[this.k]), this.slips && more ? DASH : m.pace)) { this.k++; if (this.k >= this.way.length && this.round !== undefined) this.k = this.round; }
      if (this.t > m.secs) this.leap();
      if (thief.holds && this.reached(off)) { this.caught = true; thief.holds = false; g.log.raise(wasCaught(m.id)); g.say(GIVE_IT, 4); this.leap(); }
    } else if (this.state === 'leap') {
      const k = Math.min(1, (this.leapT += M.tick) / (this.hop ? Math.max(0.5, Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z) / HOP) : LEAP)), b = this.to, up = this.hop ? 5 : Math.max(1.5, b.y - this.from.y + 1.2);
      thief.pos = { x: this.from.x + (b.x - this.from.x) * k, y: this.from.y + (b.y - this.from.y) * k + up * 4 * k * (1 - k) * 0.5, z: this.from.z + (b.z - this.from.z) * k };
      thief.facing = Math.atan2(b.x - this.from.x, b.z - this.from.z); thief.pace = m.pace;
      if (k >= 1) {
        thief.grounded = true;
        if (this.hop) { this.hop = false; this.state = 'run'; this.to = v(m.off); return; }
        // (down beside the porter: the parcel is his, and off he goes)
        if (!thief.holds && porter.holds && !this.given) { thief.holds = true; porter.holds = false; this.state = 'run'; this.to = v(m.off); this.shout(); g.startle(thief.pos); } else this.state = 'off';
      }
    }
    if (m.nudge && !this.nudged && this.state === 'run' && this.t > NUDGE && !g.saying && thief.pos.y - h.y > 2) { this.nudged = true; g.bark(m.nudge); }
    this.follow(h);
    // (nobody is gone while they can be looked at)
    if (this.state === 'off' && flat(h, thief.pos) > 12) this.away = true;
    if (this.away && flat(h, porter.pos) > GONE) this.state = 'done';
  }
  /** a hand, a blade, or a bolt */
  private reached(off: number): boolean {
    const { thief, g } = this, h = g.fight.hero.pos, { fighter, shots } = g.fight;
    if (flat(h, thief.pos) < REACH && Math.abs(h.y - thief.pos.y) < 1.3) return true;
    if (fighter.act && off < fighter.act.move.reach + 0.4 && Math.abs(angDiff(g.fight.hero.facing, Math.atan2(thief.pos.x - h.x, thief.pos.z - h.z))) < 0.9) return true;
    return shots.live.some((s) => s.by === 'hero' && Math.hypot(s.p.x - thief.pos.x, s.p.y - thief.pos.y - 1, s.p.z - thief.pos.z) < 0.9);
  }
  /** the porter: after his parcel, along the floor he is on, as well as he can; then to whoever has it */
  private follow(h: Vec): void {
    const { porter, thief, g, m } = this;
    if (this.given || (this.state === 'off' && !this.caught)) {
      if ((this.rest += M.tick) > THANKS) { porter.look = null; this.walk(porter, v(m.home), HOME); return; }
      porter.pace = 0; porter.look = { x: h.x, y: h.y + 1.5, z: h.z };
      porter.facing += angDiff(porter.facing, Math.atan2(h.x - porter.pos.x, h.z - porter.pos.z)) * 0.1;
      return;
    }
    if (porter.holds) { porter.look = null; return; }
    const goal = this.caught ? h : thief.pos, to = g.nav.nearest({ x: goal.x, y: porter.pos.y, z: goal.z }, 6);
    if (this.caught && flat(h, porter.pos) < GIVE && Math.abs(h.y - porter.pos.y) < 1.5) {
      this.given = true; porter.holds = true; porter.pace = 0;
      porter.look = { x: h.x, y: h.y + 1.5, z: h.z };
      g.log.raise(wasOn(m.id)); g.earn(m.coins); g.bark(m.thanks);
      if (g.note === GIVE_IT) g.note = null;
      return;
    }
    // (never so near that he is in the way of a camera, nor under the roof the thief is on)
    if (to && flat(to, porter.pos) > 3) this.walk(porter, to, PUFF); else { porter.pace = 0; porter.look = { x: goal.x, y: goal.y + 1.5, z: goal.z }; porter.facing += angDiff(porter.facing, Math.atan2(goal.x - porter.pos.x, goal.z - porter.pos.z)) * 0.1; }
  }
}

class DuelRun {
  readonly boys: readonly Foe[];
  readonly cast: readonly Actor[];
  /** spar: for each other; fight: the tall one for the hero; off: it is over and they still stand about */
  state: 'spar' | 'dare' | 'fight' | 'off' | 'done' = 'spar';
  private t = 0;
  private said = false;
  private readonly at: Vec;
  private wide: number;
  constructor(readonly m: Duel, private readonly g: Game) {
    const { fight, nav } = g, c = (this.at = nav.nearest(v(m.from), 2) ?? v(m.from));
    this.wide = m.ring;
    this.boys = [-1, 1].map((s) => fight.spawn('cleaver_boy', m.level, { x: c.x + s * 0.9, y: c.y, z: c.z }, { facing: (-s * Math.PI) / 2, den: m.id, rare: false }));
    this.boys[0].sparWith(this.boys[1]); this.boys[1].sparWith(this.boys[0]);
    this.cast = Array.from({ length: m.watchers }, (_, i): Actor => {
      const p = this.spot(i), n = i * 7 + 3;
      return { who: i ? `ring${i}` : 'onlooker', pos: p, facing: Math.atan2(c.x - p.x, c.z - p.z), pace: 0, grounded: true, holds: false, look: null, claps: i % 3 !== 1, sex: n % 2, age: 18 + ((n * 13) % 50) };
    });
  }
  private spot(i: number): Vec {
    // (not quite even: people do not stand like the hours of a clock)
    const a = ((i + 0.22 * Math.sin(i * 5.1)) / this.m.watchers) * TAU, r = this.wide + 0.35 * Math.sin(i * 3.7), p = { x: this.at.x + Math.sin(a) * r, y: this.at.y, z: this.at.z + Math.cos(a) * r };
    return this.g.nav.nearest(p, 1.5) ?? p;
  }
  get ball() { return { ...this.at, r: this.wide + 1.2 }; }
  stale(): boolean { return false; }
  /** they are taken away with it */
  drop(): void { for (const b of this.boys) this.g.fight.remove(b); }
  tick(): void {
    const { m, g, at, boys: [tall, other] } = this, h = g.fight.hero.pos, off = flat(h, at), level = Math.abs(h.y - at.y) < 3, here = (b: Foe): boolean => g.fight.foes.includes(b) && b.alive;
    this.t += M.tick;
    if (!this.said && off < m.near && level && !g.speaking && !g.fight.fighting) { this.said = true; g.log.raise(wasOn(m.id)); g.bark(m.says); }
    if (this.state === 'spar' && (tall.awake || other.awake || (off < INSIDE && level && !g.fight.fighting))) {
      // the other one is glad of the rest: one at a time
      this.state = 'dare'; this.t = 0; this.said = true;
      g.log.raise(wasOn(m.id)); g.bark(m.dares, true);
      tall.sparWith(null);
      if (!other.awake) other.leave(this.spot(1.5));
      this.wide += BACK;
    } else if (this.state === 'dare' && (this.t > DARE || tall.awake)) { this.state = 'fight'; tall.wake(); }
    else if (this.state === 'fight') {
      if (!here(tall)) { this.state = 'off'; if (!g.fight.fighter.down) { g.log.raise(wasCaught(m.id)); g.earn(m.coins); } }
      // (he was left standing, or the hero went down)
      else if (!tall.awake) this.state = 'off';
    }
    this.cast.forEach((a, i) => {
      const to = roomFor(g, this.spot(i));
      const dx = to.x - a.pos.x, dz = to.z - a.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, 2.6 * M.tick), who = this.state === 'fight' ? tall.pos : at;
      if (d > 0.05) a.pos = { x: a.pos.x + (dx / d) * s, y: to.y, z: a.pos.z + (dz / d) * s };
      a.facing += angDiff(a.facing, Math.atan2(at.x - a.pos.x, at.z - a.pos.z)) * 0.1;
      a.look = { x: who.x, y: who.y + 1.4, z: who.z };
    });
    if (off > LEFT) this.state = 'done';
  }
}

class GreetRun {
  readonly ball = null;
  readonly cast: readonly Actor[];
  state: 'wait' | 'said' | 'done' = 'wait';
  constructor(readonly m: Greet, private readonly g: Game) {
    this.cast = [{ who: 'porter', pos: g.nav.nearest(v(m.from), 2) ?? v(m.from), facing: 0, pace: 0, grounded: true, holds: true, look: null }];
  }
  stale(): boolean { return this.state === 'wait'; }
  drop(): void {}
  tick(): void {
    const { m, g, cast: [a] } = this, h = g.fight.hero.pos, off = flat(h, a.pos);
    a.look = { x: h.x, y: h.y + 1.5, z: h.z };
    a.facing += angDiff(a.facing, Math.atan2(h.x - a.pos.x, h.z - a.pos.z)) * 0.1;
    if (this.state === 'wait' && off < m.near && !g.speaking) { this.state = 'said'; g.log.raise(wasOn(m.id)); g.bark(m.says); }
    if (this.state === 'said' && off > GONE) this.state = 'done';
  }
}

type Run = ChaseRun | DuelRun | RoofRun | GreetRun | CartRun | LionRun;
export class Moments {
  /** what goes on, or waits for the hero to come: near one another, there may be two */
  readonly runs: Run[] = [];
  constructor(private readonly g: Game, private readonly rides: Rides) {}
  /** the chase over the train's roof */
  get roof(): RoofRun | null { return this.runs.find((r): r is RoofRun => r.m.kind === 'roof') ?? null; }
  /** the chase there is, if there is one */
  get now(): ChaseRun | null { return this.runs.find((r): r is ChaseRun => r.m.kind === 'chase') ?? null; }
  get duel(): DuelRun | null { return this.runs.find((r): r is DuelRun => r.m.kind === 'duel') ?? null; }
  get cart(): CartRun | null { return this.runs.find((r): r is CartRun => r.m.kind === 'cart') ?? null; }
  get lion(): LionRun | null { return this.runs.find((r): r is LionRun => r.m.kind === 'lion') ?? null; }
  /** what the hook may take hold of in them */
  holds(): Anchor[] { return this.runs.flatMap((r) => ('hold' in r && r.hold()) || []); }
  /** who is in them, for whoever draws them */
  get cast(): readonly Actor[] { return this.runs.flatMap((r) => r.cast); }
  /** ... and of them those the street draws (town/game.ts) */
  get people(): Passer[] {
    return this.cast.filter((a) => a.who !== 'magpie').map((a) => ({
      person: { id: a.who }, pos: this.seenAt(a), on: a.on && drawn(a.on, this.k), facing: a.facing, walking: a.pace > 0, pace: a.pace, holds: a.holds, look: a.look,
      ...(a.claps && { job: 'watch' as const }), ...(a.job && { job: a.job }), ...(a.who.startsWith('ring') && { plain: true, sex: a.sex, age: a.age }),
    }));
  }
  /** how far the picture is from the last tick to this one (game/play.ts says so) */
  k = 1;
  /** where they are in the picture: a car goes a third of a metre in a tick, and whoever stands on it may not shake */
  seenAt(a: Actor): Vec {
    if (!a.on) return a.pos;
    const d = drawn(a.on, this.k), { pose } = a.on;
    return { x: a.pos.x + d.x - pose.x, y: a.pos.y + d.y - pose.y, z: a.pos.z + d.z - pose.z };
  }
  /** ground the street keeps out of */
  get rings() { return this.runs.flatMap((r) => r.ball ?? []); }
  /** the parcel is in the hero's hands */
  get carrying(): boolean { return this.runs.some((r) => 'caught' in r && r.caught && !r.given); }
  tick(): void {
    const { g, runs } = this;
    for (const r of [...runs]) {
      r.tick();
      if (r.state === 'done' || (r.stale() && !this.due(r.m))) { r.drop(); runs.splice(runs.indexOf(r), 1); }
    }
    if (g.fight.fighting || g.framed || g.box) return;
    const m = MOMENTS.find((x) => !runs.some((r) => r.m === x) && this.due(x));
    if (m) runs.push(m.kind === 'chase' ? new ChaseRun(m, g) : m.kind === 'duel' ? new DuelRun(m, g) : m.kind === 'greet' ? new GreetRun(m, g) : m.kind === 'cart' ? new CartRun(m, g) : m.kind === 'lion' ? new LionRun(m, g) : new RoofRun(m, g, this.rides));
  }
  /** its step is on, it has not been, and the hero is not far */
  private due(m: Moment): boolean {
    const { g } = this, t = g.log.tracked();
    if (m.kind === 'greet' && !m.if.every((f) => g.log.flag(f))) return false;
    return t?.quest.id === m.quest && (t.step.text === m.step || (m.kind === 'lion' && m.also.includes(t.step.text))) && !g.log.flag(wasOn(m.id)) && flat(g.fight.hero.pos, v(m.from)) < THERE;
  }
}
