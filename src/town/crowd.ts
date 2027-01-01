// The people of the street, living their day. Everybody is somewhere on their own round (plan.ts): at a stop, or so many
// metres along a walk. Stepping aside is a small shift off it, running away is going along it fast, whichever way leads
// off. So nobody is ever lost, and nobody needs a path found. They are no bodies in the physics: nobody blocks anything.
// Far from the hero they sleep, which costs nothing; they wake where the clock says they would be. No three.js here.
import type { Vec } from '../core/hook';
import { angDiff, clamp, hash2 } from '../core/rng';
import type { HeroActionName } from '../hero/state';
import type { Job } from './jobs';
import type { Resident, Spot, TownPlan, Walk } from './plan';

/** metres from the hero where they wake, and where they sleep again */
export const WAKE = 62, SLEEP = 74; /** so much farther than they woke they fall asleep again */ const DOZE = 8;
/** they run from a danger nearer than this, and stop this far off (m); it is over after this long (s) */
const SCARED = 13, SAFE = 24, CALM = 7;
/** who is about to sit stands so far in front of the seat (m; a child nearer), and it takes so long to get there from it and back (s) */
const FRONT = 0.36, RISE = 0.45;
/** the bold stop running here already, and everybody who is no nearer than that stands and watches, out to here (m) */
const BOLD = 16, CROWD = 32;
/** the thick of it (m) */
const THICK = 5;
/** s that they clap when it is over */
const CLAPS = 5;
const RUN = 4.3;
/** ... on a bicycle; and how far apart two stop, one behind the other (m) */
const RACE = 5.6, QUEUE = 2.6;
/** how near the hero's way may come to somebody before they give way (m) */
/** m/s: slower than this he stands, and people go round him */ const STANDS = 0.8;
const ASIDE = 1.2;
/** Body width including the walking arms and a small load. */
const SHOULDERS = .65;
/** One short sidestep. The customer turns a shoulder before the courier
 * reaches the awning, then lets his coat and load clear before returning. */
interface Passage {
  x: number; z: number; face: number;
  began: number; until: number; underCover: boolean;
}
/** more rain than this and people stop nowhere wet, and hurry */
export const SHELTER = 0.35;
/** a roof further off than this is not run to (m) */
const HAVEN = 9;
/** the map of roofs goes no further than this from him (m): beyond it they only hurry */
const ROOFS = 28;
/** something falling is looked at from this far (m) */
const SEEN = 34;
/** longer than this (s) it is no start but a wonder: seen from this far (m, on the ground), and come closer to by so much at most */
const LONG = 6, WONDER = 110, CLOSER = 4;
/** A circle kept free that is this wide (m) is a stage: whoever lives in it walks off, and nobody walks in; they watch from the edge for a while, then turn back */
const STAGE = 4, WATCH = 9;
/** Who leans on a rail waves to a hero who comes into sight this near (m), and one in so many on the floor at half of that; for so long, and not again for so long (s). One after the other, so far apart (s) */
const HAIL = 24, FRIENDLY = 0.8, WAVES = 3.2, SOON = 50, NEXT = 2.5, HELLOS = 3;
/** nearer than this they think every tick, farther every fourth (m) */
const FINE = 26;
/** From SHOWN metres on nobody is drawn who stands in the dark: far off they are seen by nobody, and cost as much as those before a lit shop. The darker, the nearer it begins, up to so many metres later; from `lit` on they are always drawn */
const SHOWN = 45, DIM = { lit: 0.6, more: 20 }, until = ({ lit }: Resident): number => (lit === undefined || lit >= DIM.lit ? Infinity : SHOWN + DIM.more * lit / DIM.lit);
/** while there is no fight: farther than this (m) only every so many ticks, each at a turn of their own. Until then they go on as they went */
const EASY = 20, SELDOM = 15; /** s: whoever sleeps and was not drawn for so long is looked up at once */ const LATE = 0.12;

export interface Ball { x: number; y: number; z: number; r: number }
/** what a step to the side needs to know: the height of the ground there, or null where there is none or a wall is in between */
export type Feel = (from: Vec, x: number, z: number) => number | null;
/** A place of somebody's own for a while (they are called together, src/zone/quarrel.ts): they walk there, stand and look at that; their day waits until it is taken back */
export interface Post { x: number; z: number; look: Vec; /** what they do there with their hands */ job?: Job | null }
export interface World {
  hero: Vec; vel: Vec;
  /** 0 to 1 */
  rain: number;
  /** people run from these, and stop nowhere inside those; one of 4 m or more empties (STAGE) */
  /** how near the hero's way may come to somebody before they give way (m), when it is not the usual: he carries something wide */ berth?: number;
  danger: readonly Ball[]; keep: readonly Ball[];
  /** somebody else who comes running, and for whom they make way as for him */ runs?: { pos: Vec; vel: Vec } | null;
  /** Porters on their own timetables share the same aisles as the walkers. */
  carriers?: readonly { pos: Vec; vel: Vec }[];
  /** who has a post, by their id */ posts?: ReadonlyMap<string, Post>;
  /** is a place out of the rain, and does this one care? (an umbrella). Left out: they stop nowhere wet, and hurry, but look for no roof */ dry?(p: Vec): boolean; covered?(who: Resident): boolean;
  /** A dry spot that leaves room for customers, including the shop's second entrance. */
  canWait?(at: Vec): boolean;
  /** is this part of the city there? */
  ready(p: Vec): boolean;
  feel: Feel;
}
export type Doing = 'stand' | 'sit' | 'walk' | 'run' | 'hide';
export interface Live {
  readonly who: Resident;
  readonly pos: Vec; readonly vel: Vec;
  facing: number;
  doing: Doing;
  /** what they look at, if anything */
  look: Vec | null;
  /** 1 while they stare at it */
  stare?: number;
  /** metres from the hero */
  far: number;
  /** are they at a stop, with time for a word? */
  readonly idle: boolean;
  /** what they do there (life.ts, act), `t` seconds into it */
  act: { name: HeroActionName; t: number } | null;
  /** what their hands are at: their work here, or what they carry */
  job: Job | null;
  /** what they sit on here, over the floor (m) */
  readonly seat?: number;
  /** they came here to meet somebody (spots.ts) */
  readonly greets?: boolean;
}

class Person implements Live {
  pos: Vec = { x: 0, y: 0, z: 0 };
  vel: Vec = { x: 0, y: 0, z: 0 };
  facing = 0;
  doing: Doing = 'stand';
  look: Vec | null = null;
  far = Infinity;
  act: Live['act'] = null;
  job: Job | null = null;
  next = 0;
  awake = false;
  /** at stop `i`, or on the walk from it to the next */
  i = 0;
  walk: Walk | null = null;
  s = 0;
  t = 0;
  /** going back along it to where they set out from */
  back = false;
  /** seconds this one is behind the clock */
  lag = 0;
  /** the shift off their round, and where it is going */
  off = { x: 0, z: 0 };
  want = { x: 0, z: 0 };
  passage: Passage | null = null;
  tryAfter = 0;
  /** how far in front of their seat they are, and which way that is */
  fore = { m: 0, x: 0, z: 0 };
  /** it is their turn in this tick; if not, they only go on as they went */ turn = true; /** whoever draws them has found them there, or not, at their last turn (zone/open/people.ts) */ there: boolean | null = null;
  /** s since they last thought, where they were then, and how fast they went up or down (m/s) */
  due = 0; last: Vec = { x: 0, y: 0, z: 0 }; climb = 0; /** asleep: when they were drawn last, and when looked up in their day */ asOf = -Infinity; known = -Infinity;
  scared: 0 | 1 | -1 = 0;
  /** down on their heels until then, before they dare to run */
  frozen = -Infinity;
  calm = 0;
  /** how long they have looked at the hero beside them */
  glance = 0;
  /** 1 while something has stopped them, at which they stare (town/view.ts, Figure) */
  stare = 0;
  /** waving until then, and not again before then */
  waves = -Infinity; rested = -Infinity; hellos = 0;
  /** when they last saw a fight */
  saw = -Infinity;
  startled: { p: Vec; at: number; for: number } | null = null;
  asked = { x: NaN, z: NaN };
  /** the dry place they have run to, how long they have been out in the wet, and when they look for one again */
  haven: { x: number; z: number } | null = null; soaked = 0; looks = 0; /** ... which is a post */ posted = false;
  readonly day: number; private wide = -1; /** m: farther off they are not drawn while they sleep */ readonly shown: number;
  /** m: no point of their round is farther from their first stop */
  get round(): number { if (this.wide < 0) { const h = this.who.stops[0].spot; this.wide = 0; for (const { pts: p } of this.who.walks) for (let i = 0; i < p.length; i += 4) this.wide = Math.max(this.wide, Math.hypot(p[i] - h.x, p[i + 1] - h.y, p[i + 2] - h.z)); } return this.wide; }
  constructor(readonly who: Resident) { this.shown = until(who); this.day = who.walks.length ? who.stops.reduce((n, s, i) => n + s.secs + who.walks[i].length / who.pace, 0) : Infinity; }
  get begun(): number { return this.who.from ?? hash2(this.who.seed, 3) * this.day; }
  /** whose legs go first when a fight breaks out: one in three, and of the old and the small two */
  get freezes(): boolean { const { who } = this; return who.role !== 'runner' && !who.carries && hash2(who.seed, 33) < (who.kind === 'child' || who.voice === 'granny' ? 0.66 : 0.36); }
  /** not the old, and no child */
  get bold(): boolean { const { who } = this; return who.kind !== 'child' && who.voice !== 'granny' && hash2(who.seed, 21) > 0.3; }
  get spot(): Spot { return this.who.stops[this.i].spot; }
  get seat(): number | undefined { return this.spot.seat; }
  get greets(): boolean { return !!this.spot.greets && !this.walk; }
  get idle(): boolean { return !this.walk && !this.scared && Math.abs(this.off.x) + Math.abs(this.off.z) < 0.2; }

  /** where the clock has them, if nothing happened on the way */
  by(clock: number): void {
    const { who } = this;
    this.walk = null; this.s = 0; this.i = 0; this.t = 0; this.back = false;
    if (!who.walks.length) return;
    let t = (clock - this.lag + this.begun) % this.day;
    if (t < 0) t += this.day;
    for (let i = 0; i < who.stops.length; i++) {
      const { secs } = who.stops[i], w = who.walks[i], on = w.length / who.pace;
      this.i = i;
      if (t < secs) { this.t = t; return; }
      if ((t -= secs) < on) { this.walk = w; this.s = t * who.pace; return; }
      t -= on;
    }
  }
  /** and the other way round: how far into their day they are */
  hour(): number {
    const { who } = this;
    let t = 0;
    for (let i = 0; i < this.i; i++) t += who.stops[i].secs + who.walks[i].length / who.pace;
    return this.walk ? t + who.stops[this.i].secs + this.s / who.pace : t + Math.min(this.t, who.stops[this.i].secs);
  }
}

/** the point `s` metres along a walk, and the way it goes there */
export function along(w: Walk, s: number, out: Vec, way?: { x: number; z: number }): Vec {
  const p = w.pts, n = p.length / 4;
  let lo = 0, hi = n - 2;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (p[m * 4 + 3] <= s) lo = m; else hi = m - 1; }
  const a = lo * 4, b = a + 4, l = p[b + 3] - p[a + 3], k = l > 1e-6 ? clamp((s - p[a + 3]) / l, 0, 1) : 1;
  out.x = p[a] + (p[b] - p[a]) * k; out.y = p[a + 1] + (p[b + 1] - p[a + 1]) * k; out.z = p[a + 2] + (p[b + 2] - p[a + 2]) * k;
  if (way && l > 1e-6) { const h = Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]) || 1; way.x = (p[b] - p[a]) / h; way.z = (p[b + 2] - p[a + 2]) / h; }
  return out;
}

/** is anything of that ball in the picture? */ type Sees = (x: number, y: number, z: number, r: number) => boolean;
/** a camera's matrixWorld, how far it is zoomed in, and from how many metres on people are tiny in it */ interface Lens { readonly at: ArrayLike<number>; readonly zoom: number; readonly small?: number }
/** So far (m, and radians: 3 degrees) a lens may move and turn before those in its picture are picked anew */ const MOVED = 0.5, TURNED = 0.0524, SAME = 1 + 2 * Math.cos(TURNED);
/** Has a lens gone farther than that? Of two matrixWorlds: what their axes have in common says how far one is turned from the other */
const moved = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => { let same = 0; for (let i = 0; i < 11; i++) if (i % 4 < 3) same += a[i]! * b[i]!; return same < SAME || Math.hypot(a[12]! - b[12]!, a[13]! - b[13]!, a[14]! - b[14]!) > MOVED; };

/** those who live near each other, in a ball that holds all of their rounds */
interface Block { x: number; y: number; z: number; r: number; people: Person[] }
/** m: how wide a block is, and how high */ const BLOCK = 24, STOREY = 12;
function blocksOf(all: readonly Person[]): Block[] {
  const by = new Map<string, Person[]>(), at = (a: Person): Spot => a.who.stops[0].spot;
  // (whoever goes far has a block alone, or all the others in it would be asked for along with them)
  all.forEach((a, i) => { const { x, y, z } = at(a), k = a.round > BLOCK ? `${i}` : `${Math.floor(x / BLOCK)} ${Math.floor(y / STOREY)} ${Math.floor(z / BLOCK)}`, l = by.get(k); if (l) l.push(a); else by.set(k, [a]); });
  return [...by.values()].map((people) => { const mid = (of: (s: Spot) => number): number => { let low = Infinity, high = -Infinity; for (const a of people) { const v = of(at(a)); low = Math.min(low, v); high = Math.max(high, v); } return (low + high) / 2; }, x = mid((s) => s.x), y = mid((s) => s.y), z = mid((s) => s.z); return { x, y, z, r: Math.max(...people.map((a) => Math.hypot(at(a).x - x, at(a).y - y, at(a).z - z) + a.round)), people }; });
}

export class Crowd {
  private readonly all: Person[] = [];
  private readonly up = new Set<Person>();
  private clock = 0;
  private n = 0;
  private turn = 0;
  /** how many people the last tick thought about, for the readings */
  thought = 0;

  add(plan: TownPlan): void { for (const r of plan.residents) this.all.push(new Person(r)); this.blocks = null; }
  get awake(): Iterable<Live> { return this.up; }
  get size(): number { return this.up.size; }
  get people(): number { return this.all.length; }

  /** there was a fight here: for a while who comes by slows down and looks at the place */
  aftermath(p: Vec, secs = 40): void { this.after = { p, until: this.clock + secs }; }
  /** when somebody last began to wave */
  private hailed = -Infinity;
  private hails(a: Person, w: World): boolean {
    const { who, pos } = a, x = w.hero.x - pos.x, z = w.hero.z - pos.z, d = Math.hypot(x, z), { greets } = a, high = greets || who.role === 'watcher';
    if (this.clock < a.rested || (!greets && this.clock - this.hailed < NEXT) || (!high && (who.role === 'vendor' || who.role === 'runner' || !!who.carries || hash2(who.seed, 23) < FRIENDLY || Math.hypot(w.vel.x, w.vel.z) < 0.5))) return false;
    // (before them, not under their feet and not behind their back)
    if (d < 2.5 || d > (high ? HAIL : HAIL / 2) || Math.abs(w.hero.y - pos.y) > 12 || (Math.sin(a.facing) * x + Math.cos(a.facing) * z) / d < 0.25) return false;
    // (who came to meet him waves again, until he has seen it)
    if (greets) { a.waves = this.clock + WAVES + hash2(who.seed, this.n); a.rested = a.waves + (++a.hellos % HELLOS ? 2 : SOON); return true; }
    this.hailed = this.clock; a.waves = this.clock + WAVES; a.rested = this.clock + SOON * (0.8 + 0.6 * hash2(who.seed, this.n));
    return true;
  }
  private after: { p: Vec; until: number } | null = null;

  /** what everybody has stopped for, as long as it lasts */
  private marvel: { p: Vec; until: number } | null = null;
  /** Something falls: everybody who can see it looks up, the nearest first. What lasts longer than LONG is seen from all over a
   *  square: they stop, one after the other, turn to it and stare, and a few of the near ones come closer */
  notice(p: Vec, secs = 2.4): void {
    if (secs > LONG) { this.marvel = { p, until: this.clock + secs }; for (const a of this.up) this.marvels(a, true); return; }
    for (const a of this.up) {
      const d = Math.hypot(p.x - a.pos.x, p.y - a.pos.y, p.z - a.pos.z);
      if (d < SEEN && !a.scared && !a.startled) a.startled = { p, at: this.clock + 0.15 + d / 60 + hash2(a.who.seed, this.n) * 0.35, for: secs * (0.8 + 0.5 * hash2(a.who.seed, this.n, 1)) };
    }
  }

  /** `now`: it has just happened; else they come upon it */
  private marvels(a: Person, now = false): void {
    const { marvel: m } = this;
    if (!m || a.scared || a.startled && a.startled.for > LONG) return;
    const d = Math.hypot(m.p.x - a.pos.x, m.p.z - a.pos.z), left = m.until - this.clock;
    if (d > WONDER || Math.abs(m.p.y - a.pos.y) > WONDER / 2 || left < LONG) return;
    a.startled = { p: m.p, at: this.clock + (now ? 0.15 + d / 60 : 0.4) + hash2(a.who.seed, 41) * 1.1, for: left * (0.75 + 0.25 * hash2(a.who.seed, 42)) };
  }

  tick(dt: number, w: World): void {
    this.clock += dt;
    this.n++;
    this.thought = 0;
    this.wake(w);
    const calm = !w.danger.length;
    for (const a of this.up) {
      // (most of them, most of the time: not even their distance is asked)
      a.turn = !calm || a.scared !== 0 || a.far < EASY || (this.n + a.who.seed) % SELDOM === 0;
      if (!a.turn) { a.due += dt; a.pos.x += a.vel.x * dt; a.pos.y += a.climb * dt; a.pos.z += a.vel.z * dt; continue; }
      a.far = Math.hypot(a.pos.x - w.hero.x, a.pos.y - w.hero.y, a.pos.z - w.hero.z);
      if (a.far > (a.who.wakes === undefined ? SLEEP : a.who.wakes + DOZE) || !w.ready(a.pos)) { this.sleep(a); continue; }
      a.due += dt;
      if (!calm && !a.scared && a.far >= FINE && (this.n + a.who.seed) % 4) { a.pos.x += a.vel.x * dt; a.pos.y += a.climb * dt; a.pos.z += a.vel.z * dt; continue; }
      this.thought++;
      const { due } = a; a.due = 0; this.live(a, due, w);
    }
  }
  /** how many there were when the sleepers were last gone through */ private looked = 0;
  /** a few of the sleepers each tick */
  private wake(w: World): void {
    const p = { x: 0, y: 0, z: 0 };
    // (whoever has just been added is looked at at once: they have to stand there before he sees the place, and a long list took a third of a second)
    const many = this.looked < this.all.length ? this.all.length : Math.ceil(this.all.length / 20); this.looked = this.all.length;
    for (let k = many; k > 0; k--) {
      const a = this.all[this.turn = (this.turn + 1) % this.all.length];
      if (a.awake) continue;
      const home = a.spot;
      // (nobody's round is wider than this)
      if (Math.hypot(home.x - w.hero.x, home.y - w.hero.y, home.z - w.hero.z) > WAKE + 60) continue;
      a.by(this.clock);
      this.place(a, p);
      if (Math.hypot(p.x - w.hero.x, p.y - w.hero.y, p.z - w.hero.z) > (a.who.wakes ?? WAKE) || !w.ready(p)) continue;
      Object.assign(a, { awake: true, turn: true, there: null, far: Math.hypot(p.x - w.hero.x, p.y - w.hero.y, p.z - w.hero.z), due: 0, scared: 0, calm: 0, startled: null, look: null, off: { x: 0, z: 0 }, want: { x: 0, z: 0 }, fore: { m: 0, x: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, pos: { ...p }, last: { ...p }, climb: 0, facing: a.walk ? a.facing : a.spot.face });
      a.passage = null; a.tryAfter = 0;
      this.up.add(a); this.stays = 0;
    }
  }
  /** Everybody within `reach` who is not awake, where the clock has them just now: to be seen from far off, not to be met. Nobody is thought about.
   *  `sees`: is anything of that ball in the picture? Asked about all of somebody's round, before it is worked out where on it they are */
  private blocks: readonly Block[] | null = null;
  /** who of them all may be in the picture (`small`: who stands beyond Lens.small, `near`: the others), and the lens they were picked for */ private picked: readonly Person[] = []; private readonly near: Person[] = []; private readonly small: Person[] = []; private from: number[] | null = null;
  dozing(eye: Vec, reach: number, sees?: Sees, /** if it is given, they are picked anew only once it has turned or moved a little; without those who are given by `tiny` */ lens?: Lens): Generator<Live> { this.looks(eye, reach, sees, lens); this.asked++; return this.now(this.near, eye, reach, !!lens); }
  private asked = 0;
  /** in how many ticks `tiny` has to give them again */ private stays = 0;
  /** Those of them who are beyond `lens.small`. A step of theirs is less than a pixel or two: they are given every third time, and at once when others are in the picture or somebody has woken or fallen asleep. Null: they stand where they were given last */
  tiny(eye: Vec, reach: number, sees: Sees, lens: Lens): Generator<Live> | null { const anew = this.looks(eye, reach, sees, lens); if (!anew && this.stays-- > 0) return null; this.stays = 2; if (!anew) this.split(eye, lens); return this.now(this.small, eye, reach); }
  /** true: they were picked anew */
  private looks(eye: Vec, reach: number, sees: Sees | undefined, lens: Lens | undefined): boolean {
    if (this.blocks && lens && this.from && this.from[16] === lens.zoom && !moved(this.from, lens.at)) return false;
    this.picked = this.pick(eye, reach, sees, !!lens); this.from = lens ? [...Array.from(lens.at), lens.zoom] : null; this.stays = 0; this.split(eye, lens); return true;
  }
  /** who of them is so far off just now that they are tiny */
  private split(eye: Vec, lens: Lens | undefined): void {
    const { near, small } = this, from = lens?.small ?? Infinity, p = this.on; near.length = small.length = 0;
    for (const a of this.picked) { if (from === Infinity || a.awake) { near.push(a); continue; } a.by(this.clock); this.place(a, p); (Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) > from ? small : near).push(a); }
  }
  /** `turns`: they are looked up in their day by turns, every fourth time, and go on evenly until then */
  private *now(all: readonly Person[], eye: Vec, reach: number, turns = false): Generator<Live> {
    for (const a of all) {
      if (a.awake) continue;
      const since = this.clock - a.asOf; a.asOf = this.clock;
      if (!(a.turn = !turns || since > LATE || (this.asked + a.who.seed) % 4 === 0)) { a.pos.x += a.vel.x * since; a.pos.y += a.climb * since; a.pos.z += a.vel.z * since; if (a.far <= Math.min(reach, a.shown)) yield a; continue; }
      const { y } = a.pos, gone = this.clock - a.known; a.known = this.clock;
      const { who } = a, way = this.way;
      a.by(this.clock);
      this.place(a, a.pos, way);
      if ((a.far = Math.hypot(a.pos.x - eye.x, a.pos.y - eye.y, a.pos.z - eye.z)) > Math.min(reach, a.shown)) continue;
      const on = !!a.walk;
      a.facing = on ? Math.atan2(way.x, way.z) : a.spot.face;
      a.vel.x = on ? way.x * who.pace : 0; a.vel.z = on ? way.z * who.pace : 0; a.climb = on && turns && gone > 0 && gone < LATE * 2 ? clamp(a.climb + (a.pos.y - y) / gone, -1.5, 1.5) : 0;
      a.job = on ? who.carries ?? null : a.spot.job ?? (a.spot.kind === 'sit' ? 'sit' : null);
      a.doing = on ? 'walk' : a.spot.kind === 'sit' ? 'sit' : 'stand';
      yield a;
    }
  }
  /** `more`: those just beside the picture too, as many as may come into it before they are picked again */
  private pick(eye: Vec, reach: number, sees: Sees | undefined, more: boolean): Person[] {
    const picked: Person[] = [], beside = (far: number): number => (more ? MOVED + far * TURNED : 0), off = (p: Vec): number => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z);
    // (a whole block of the city first: whoever is in none that is in the picture is not touched)
    for (const b of this.blocks ??= blocksOf(this.all)) {
      const d = off(b), wide = b.r + beside(d + b.r); if (d > reach + wide || (sees && !sees(b.x, b.y, b.z, wide + 1))) continue;
      for (const a of b.people) { const home = a.who.stops[0].spot, d = off(home), r = a.round + beside(d + a.round); if (d <= Math.min(reach, a.shown) + r && (!sees || sees(home.x, home.y, home.z, r + 1))) picked.push(a); }
    }
    return picked;
  }
  private sleep(a: Person): void {
    this.up.delete(a); this.stays = 0;
    a.awake = false; a.asOf = a.known = -Infinity; a.there = null;
    if (!Number.isFinite(a.day)) return;
    // the day goes on from here, and from now: not from when they last thought
    a.lag = (this.clock - a.due + a.begun - a.hour()) % a.day;
  }
  private place(a: Person, out: Vec, way?: { x: number; z: number }): void {
    if (a.walk) along(a.walk, a.s, out, way); else { const s = a.spot; out.x = s.x; out.y = s.y; out.z = s.z; }
  }

  // ---------------------------------------------------------------- one of them
  private readonly on: Vec = { x: 0, y: 0, z: 0 };
  private readonly way = { x: 0, z: 1 };
  private live(a: Person, dt: number, w: World): void {
    const { who } = a, wet = w.rain > SHELTER, rides = who.carries === 'ride';
    let near: Ball | null = null, off = Infinity;
    for (const b of w.danger) { const d = gap(a.pos, b); if (d < off) { off = d; near = b; } }

    // (from a balcony it is only something to see)
    const over = !who.walks.length && !!near && a.pos.y - near.y > 2.5, safe = a.bold ? BOLD : SAFE;
    if (near && off < SCARED && !a.scared && !over) {
      this.bolt(a, w);
      // (right beside it nobody stops to think)
      if (a.walk && off > THICK && a.freezes) a.frozen = this.clock + 2.5 + 4 * hash2(who.seed, 34);
    }
    if (a.frozen > this.clock && off < THICK - 1) a.frozen = -Infinity;
    const down = a.frozen > this.clock;
    let pace = 0;
    a.look = null;
    const post = a.scared ? undefined : w.posts?.get(who.id); if (post) a.haven = post; else if (a.posted) a.haven = null; a.posted = !!post;
    if (a.scared) {
      // (nobody goes back to their day while it goes on)
      a.calm = off < CROWD ? 0 : a.calm + dt;
      if (off < safe && a.walk && !down) {
        // the one way was wrong, or somebody cut it off
        if (Math.floor(a.t) !== Math.floor((a.t += dt)) && off < SCARED) this.turnRound(a, w);
        pace = rides ? RACE : RUN;
        a.s += a.scared * pace * dt;
        if ((a.s <= 0 || a.s >= a.walk.length) && !this.onward(a, w)) { a.s = clamp(a.s, 0, a.walk.length); pace = 0; }
      }
      if (near && !pace) a.look = near;
      if (a.calm > CALM) {
        a.scared = 0; a.t = 0;
        // (the day goes on from here)
        if (a.walk && a.s >= a.walk.length) this.arrive(a);
      }
    } else if (post || this.shelters(a, dt, w)) {
      // (their day stands still until it is over)
    } else if (a.walk) {
      pace = who.pace * (wet && !a.spot.dry ? 1.35 : wet ? 1.12 : 1);
      if (a.startled && this.clock > a.startled.at) pace = 0;
      // nobody walks back into it: they watch from where they are until it is over
      const ahead = (m: number): Vec => along(a.walk!, clamp(a.s + (a.back ? -m : m), 0, a.walk!.length), this.on);
      if (near && off < SAFE + 12) {
        const on = worst(ahead(8), w.danger);
        if (on < SAFE && on < off) { pace = 0; a.look = near; }
      }
      // (up first, then off)
      if (a.spot.kind === 'sit' && !a.back && a.s < 0.01 && a.fore.m < this.front(a) - 0.02) pace = 0;
      if (rides && pace) for (const b of this.up) if (b !== a && b.walk === a.walk && b.s > a.s && b.s - a.s < QUEUE && Math.hypot(b.vel.x, b.vel.z) < 1) pace = 0;
      const { after } = this;
      if (pace && after && this.clock < after.until && Math.hypot(after.p.x - a.pos.x, after.p.z - a.pos.z) < 9 && Math.abs(after.p.y - a.pos.y) < 3) { pace *= 0.55; a.look = after.p; }
      for (const b of w.keep) if (b.r >= STAGE && pace) {
        const out = flat(a.pos, b);
        // off it by the shorter way, and quickly
        if (out < b.r) { pace *= 1.35; if (flat(ahead(6), b) < flat(ahead(-6), b) - 1) a.back = !a.back; }
        else if (out < b.r + 4 && flat(ahead(2.5), b) < b.r + 0.4) {
          pace = 0; a.look = { x: b.x, y: b.y + 1.5, z: b.z };
          if ((a.t += dt) > WATCH * (1 + hash2(who.seed, a.i))) { a.back = !a.back; a.t = 0; }
        }
      }
      a.s += a.back ? -pace * dt : pace * dt;
      if (a.s >= a.walk.length) this.arrive(a); else if (a.s <= 0 && a.back) { a.walk = null; a.back = false; a.s = a.t = 0; }
    } else {
      a.t += dt;
      if (who.walks.length && (a.t >= who.stops[a.i].secs || (wet && !a.spot.dry && !(w.dry && a.far < ROOFS && w.dry(a.pos))) || inside(a.spot, w.keep) || (a.t < 1 && this.taken(a)))) { a.walk = who.walks[a.i]; a.s = a.t = 0; a.back = false; }
    }
    this.marvels(a);
    const wonder = a.startled && a.startled.for > LONG && this.clock > a.startled.at && !a.scared ? a.startled.p : null;
    a.stare = 0;
    if (a.startled && this.clock > a.startled.at) { a.look = a.startled.p; if (this.clock > a.startled.at + a.startled.for) a.startled = null; }
    if (post) a.look = post.look;

    const { on, way } = this;
    this.place(a, on, way);
    if (a.back) { way.x = -way.x; way.z = -way.z; }
    // The dry spot can be several metres away from the person's usual stop.
    // Check the pass there, even while the rest of their round is on hold.
    if (!post && !a.scared && !a.spot.snug && (a.haven || (!a.walk && a.spot.kind === 'customer')) &&
        !w.keep.length && a.far < 10) this.passing(a, on, w);
    else a.passage = null;
    const pass = a.passage, returning = pass && this.clock > pass.until;
    if (pass && !returning) {
      a.want.x = pass.x - on.x; a.want.z = pass.z - on.z;
      a.look ??= { x: w.hero.x, y: w.hero.y + 1.45, z: w.hero.z };
    } else if (a.haven && !a.scared) { a.want.x = a.haven.x - on.x; a.want.z = a.haven.z - on.z; if (post) this.parts(a, post, w); } else this.aside(a, on, way, pace, w);
    if (!pass && wonder && a.bold && !a.greets && !a.spot.job && a.doing !== 'sit') this.nearer(a, on, wonder);
    // (who walks by goes round whoever stands there at a walk: twice as fast sideways, and their feet come a metre apart)
    const his = Math.hypot(w.vel.x, w.vel.z), gx = a.want.x - a.off.x, gz = a.want.z - a.off.z, g = Math.hypot(gx, gz);
    const quick = pass ? Math.min(g * 9, returning ? 1.1 : .55 + 14 * (this.clock - pass.began), 2.15)
      : his > 5 || a.scared || (a.haven && !post) ? 4.2 : pace && his < STANDS ? 1 : 2;
    const k = g > 1e-4 ? Math.min(1, (quick * dt) / g) : 0;
    a.off.x += gx * k; a.off.z += gz * k;
    const walkingBack = !a.walk && a.spot.kind === 'stand' && !a.spot.snug && Math.abs(a.off.x) + Math.abs(a.off.z) > .04;
    if ((pace > 0 || walkingBack) && a.far < 12 && !post && !rides && !a.scared && !a.haven && !pass && !w.keep.length) {
      for (const b of this.up) {
        if (b === a || b.far > 14 || b.there === false) continue;
        this.separate(a, on, b.pos, dt, w);
      }
      if (w.carriers) for (const b of w.carriers) this.separate(a, on, b.pos, dt, w);
    }

    const fx = a.fore.x * a.fore.m, fz = a.fore.z * a.fore.m;
    this.rise(a, dt);
    const gox = a.fore.x * a.fore.m - fx, goz = a.fore.z * a.fore.m - fz, x = on.x + a.off.x + fx + gox, z = on.z + a.off.z + fz + goz, moved = Math.abs(a.off.x) + Math.abs(a.off.z) > 0.15;
    // (from where they are, a foot on; else all the way from their round. With no ground there they come back to it)
    const ground = moved ? (w.feel(a.pos, x, z) ?? w.feel(on, x, z)) : on.y, y = ground ?? on.y;
    if (ground === null) { const k = Math.max(0, 1 - 4 * dt); a.off.x *= k; a.off.z *= k; }
    // (the sitting down and the getting up are no steps)
    const { last } = a, vx = (x - last.x - (a.walk ? 0 : gox)) / dt, vz = (z - last.z - (a.walk ? 0 : goz)) / dt, e = 1 - Math.exp(-12 * dt);
    a.vel.x += (vx - a.vel.x) * e; a.vel.z += (vz - a.vel.z) * e;
    a.climb = a.walk && Math.abs(y - last.y) < dt * 1.5 ? (y - last.y) / dt : 0;
    a.pos.x = last.x = x; a.pos.y = last.y = y; a.pos.z = last.z = z;

    const speed = Math.hypot(a.vel.x, a.vel.z), still = speed < 0.25 && pace === 0;
    // whoever is far enough off, or high enough up, watches; a runner only looks back
    const watches = near && still && who.role !== 'runner' && (over || off >= SCARED) && off < CROWD ? near : null;
    if (watches) { a.saw = this.clock; a.look = { x: watches.x, y: watches.y + 1.2, z: watches.z }; }
    a.doing = a.scared && still && (off < SCARED || down) ? 'hide' : speed > 2.6 ? 'run' : !still ? 'walk' : !a.walk && a.spot.kind === 'sit' && !moved && !a.scared && (a.doing === 'sit' || Math.abs(angDiff(a.facing, a.spot.face)) < 0.45) ? 'sit' : 'stand';
    // (nobody turns a bicycle on the spot)
    const gapes = wonder && still && a.doing === 'stand' && !rides && !a.spot.job ? wonder : null;
    if (gapes) a.stare = 1;
    const face = rides && still ? a.facing : post && still ? Math.atan2(post.look.x - x, post.look.z - z) : gapes ? Math.atan2(gapes.x - x, gapes.z - z) : !still && speed > 0.25 ? (pace > 0 && !a.scared ? Math.atan2(way.x, way.z) : Math.atan2(a.vel.x, a.vel.z)) : near && !over && (a.scared || (watches && a.doing !== 'sit')) ? Math.atan2(near.x - x, near.z - z) : a.walk || moved ? a.facing : a.spot.face;
    const turns = pass ? returning ? a.spot.face : pass.face : face;
    a.facing += angDiff(a.facing, turns) * (1 - Math.exp(-(rides ? 5 : a.scared ? 12 : 7) * dt));
    // (who carries something has it with them all day: it goes nowhere when they stop)
    a.job = a.doing === 'sit' ? 'sit' : (!a.walk && still && !moved && !a.scared && a.spot.job) || (rides && still ? 'astride' : who.carries ?? null);
    if (!who.carries && a.job !== 'kite' && a.doing !== 'sit') {
      if (a.doing === 'hide') a.job = a.spot.job === 'kite' ? 'kite' : 'duck';
      // the bold shout and wave their fists, each in bouts of their own; the rest point, or only stand there
      else if (watches) { const k = (this.clock * 0.22 + hash2(who.seed, 22)) % 1; a.job = a.bold ? (k < 0.5 ? 'cheer' : k < 0.75 ? 'point' : null) : k < 0.2 ? 'point' : over ? a.job : null; }
      else if (!near && still && a.bold && this.clock - a.saw < CLAPS) a.job = 'watch';
      else if (!near && a.idle && still && a.job !== 'duck' && !a.startled && (this.clock < a.waves || this.hails(a, w))) { a.job = 'wave'; a.look = { x: w.hero.x, y: w.hero.y + 1.5, z: w.hero.z }; }
    }
    if (post && still) a.job = post.job ?? null;
    // what is done here, each in their own time
    const does = a.idle && still ? a.spot.act : undefined;
    if (!does || (a.act && (a.act.t += dt) > 3)) a.act = null;
    if (does && !a.act && this.clock > a.next) { if (a.next) a.act = { name: does.name, t: 0 }; a.next = this.clock + does.every * (0.6 + 0.8 * hash2(who.seed, this.n)); }
    if (!a.look && a.idle && a.spot.see) a.look = a.spot.see;
    // heads turn after whoever runs by
    if (!a.look && !pace && who.role !== 'runner') for (const b of this.up) if (b.who.kind === 'thief' && Math.hypot(b.pos.x - x, b.pos.y - y, b.pos.z - z) < 8) { a.look = { x: b.pos.x, y: b.pos.y + 1.3, z: b.pos.z }; break; }
    // a glance at whoever comes by
    if (!a.look && !a.act && a.far < 5.5) {
      a.glance += dt;
      if (a.glance < 1.6 + hash2(who.seed, 9) * 2) a.look = { x: w.hero.x, y: w.hero.y + 1.5, z: w.hero.z };
    } else if (a.far > 9) a.glance = 0;
  }
  /** some of those who are not far off come a few steps closer, as far as there is floor */
  private nearer(a: Person, on: Vec, p: Vec): void {
    // They still turn to watch. Even an empty-handed doctor has
    // a privacy screen and a bed between her and the procession.
    if (!a.walk && (a.spot.snug || a.spot.kind === 'vendor')) return;
    const x = p.x - on.x, z = p.z - on.z, d = Math.hypot(x, z), go = Math.min(CLOSER, d - 12) * hash2(a.who.seed, 43);
    if (d < WONDER / 2 && go > 0.5 && !a.want.x && !a.want.z) { a.want.x = (x / d) * go; a.want.z = (z / d) * go; }
  }
  private front(a: Person): number { return a.who.kind === 'child' ? FRONT * 0.75 : FRONT; }
  /** how far in front of a seat they are by now: there as they come to it and as they leave, over it while they sit */
  /** A shower: whoever has no umbrella and stands or walks in the wet runs to the nearest place that a roof or an awning keeps dry, one after the other, and stays until it is over */
  private shelters(a: Person, dt: number, w: World): boolean {
    if (w.rain < SHELTER || !w.dry || a.who.carries === 'ride' || a.who.role === 'vendor' || w.covered?.(a.who)) { a.haven = null; a.soaked = 0; return false; }
    if (a.haven) return true; if (a.far > ROOFS) return false;
    // (under a roof already: they go on below it, and wait at its edge)
    if (w.dry(a.pos)) {
      a.soaked = 0;
      return !!a.walk && !w.dry(along(a.walk, clamp(a.s + (a.back ? -1.5 : 1.5), 0, a.walk.length), this.on)) && w.canWait?.(a.pos) !== false;
    }
    a.soaked += dt; if (a.soaked < 0.4 + 2.2 * hash2(a.who.seed, 61) || this.clock < a.looks) return false; a.looks = this.clock + 1.2;
    const from = hash2(a.who.seed, 62) * Math.PI * 2;
    for (let r = 1; r <= HAVEN; r += 0.8) for (let k = 0; k < 12; k++) {
      const t = from + (k / 12) * Math.PI * 2, x = a.pos.x + Math.sin(t) * r, z = a.pos.z + Math.cos(t) * r; if (!w.dry({ x, y: a.pos.y, z }) || this.crowded(a, x, z)) continue;
      const y = w.feel(a.pos, x, z);
      if (y !== null && w.dry({ x, y, z }) && w.canWait?.({ x, y, z }) !== false) { a.haven = { x, z }; return true; }
    }
    return false;
  }
  /** who stands at a post lets him through, and is back at once */
  private parts(a: Person, p: Post, w: World): void {
    if (Math.abs(w.hero.y - a.pos.y) > 2) return; const x = p.x - w.hero.x, z = p.z - w.hero.z, d = Math.hypot(x, z), go = 0.95 - d; if (go > 0 && d > 0.01) { a.want.x += (x / d) * go; a.want.z += (z / d) * go; }
  }
  private crowded(a: Person, x: number, z: number): boolean {
    for (const b of this.up) {
      if (b === a || Math.abs(b.pos.y - a.pos.y) >= 2) continue;
      const p = b.passage && b.passage.until > this.clock ? b.passage : b.haven ?? b.pos;
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < .36) return true;
    }
    return false;
  }
  private passing(a: Person, on: Vec, w: World): void {
    const { hero, vel } = w, home = a.haven ?? on;
    if (a.passage && (a.passage.underCover !== !!a.haven || this.clock > a.passage.until + 1.5)) a.passage = null;
    if ((a.passage && this.clock <= a.passage.until) || this.clock < a.tryAfter || Math.abs(hero.y - a.pos.y) > 1.5) return;
    const speed = Math.hypot(vel.x, vel.z);
    if (speed < 3 || Math.hypot(home.x - a.pos.x, home.z - a.pos.z) > 1.5) return;
    const ux = vel.x / speed, uz = vel.z / speed;
    const dx = home.x - hero.x, dz = home.z - hero.z;
    const seconds = (dx * ux + dz * uz) / speed, side = dz * ux - dx * uz;
    const berth = w.berth ?? ASIDE;
    // Begin when the runner's one-second forecast reaches our personal
    // space, before the ordinary avoidance would cause an abrupt dodge.
    if (seconds < 0 || Math.abs(side) >= berth || (Math.max(0, seconds - 1) * speed) ** 2 + side ** 2 >= berth ** 2) return;
    // Stay on the side already chosen. When the way is dead ahead, try both.
    // A narrow awning may only have room for a half step. Never step into
    // the wet, off the ledge, over a rail or into another customer's spot.
    const first = Math.abs(side) > .08 ? Math.sign(side) : a.who.seed % 2 ? 1 : -1;
    a.tryAfter = this.clock + .22;
    // A shop awning can end less than a metre from the runner's line.
    // A shorter step under it still gets both shoulders past one another.
    const widths = [berth + .08, berth * .89, berth * .82];
    if (a.haven && berth === ASIDE) widths.push(.79, .68);
    for (const s of Math.abs(side) < .2 ? [first, -first] : [first]) {
      for (const width of widths) {
        const shift = s * width - side;
        if (shift * s < .06) continue;
        const x = home.x - uz * shift, z = home.z + ux * shift;
        // A procession crossing the square only reserves its own route.
        // Watching it must not pin everyone else in the courier's way.
        if (w.runs && Math.abs(w.runs.pos.y - a.pos.y) < 2) {
          const { pos, vel } = w.runs, dx = x - pos.x, dz = z - pos.z;
          const t = clamp((dx * vel.x + dz * vel.z) / Math.max(.01, vel.x ** 2 + vel.z ** 2), 0, 1.5);
          if ((dx - t * vel.x) ** 2 + (dz - t * vel.z) ** 2 < ASIDE ** 2) continue;
        }
        if (a.haven && (!w.dry?.({ x, y: a.pos.y, z }) || w.canWait?.({ x, y: a.pos.y, z }) === false)) continue;
        const y = w.feel(a.pos, x, z);
        if (y === null || Math.abs(y - a.pos.y) > .23 || this.crowded(a, x, z)) continue;
        const face = Math.atan2(-ux + s * uz * .65, -uz - s * ux * .65);
        a.passage = { x, z, face, began: this.clock, until: this.clock + seconds + clamp(4.7 / speed, .5, .86), underCover: !!a.haven };
        a.asked.x = NaN;
        return;
      }
    }
  }
  private rise(a: Person, dt: number): void {
    const { stops } = a.who, { walk, fore } = a, to = stops[(a.i + 1) % stops.length].spot;
    let seat: Spot | null = null, want = 0;
    if (!walk) { if (a.spot.kind === 'sit') { seat = a.spot; want = a.doing === 'sit' && !a.scared ? 0 : 1; } }
    else if (a.spot.kind === 'sit' && a.s < 1.2) { seat = a.spot; want = 1 - a.s / 1.2; }
    else if (to.kind === 'sit' && walk.length - a.s < 1.2) { seat = to; want = 1 - (walk.length - a.s) / 1.2; }
    if (seat) { fore.x = Math.sin(seat.face); fore.z = Math.cos(seat.face); }
    const go = want * this.front(a) - fore.m, most = (FRONT / RISE) * dt;
    fore.m += clamp(go, -most, most);
  }
  /** is somebody at their place already? */
  private taken(a: Person): boolean { for (const b of this.up) if (b !== a && !b.walk && b.far < SLEEP && Math.hypot(b.spot.x - a.spot.x, b.spot.z - a.spot.z) < 0.6 && Math.abs(b.spot.y - a.spot.y) < 1 && b.t >= a.t && (b.t > a.t || b.who.seed > a.who.seed)) return true; return false; }
  private arrive(a: Person): void {
    const over = Math.max(0, a.s - a.walk!.length), { stops, walks } = a.who;
    a.walk = null; a.back = false; a.s = 0; a.t = 0; a.i = (a.i + 1) % stops.length;
    // who does not stop there goes straight on
    if (!stops[a.i].secs) { a.walk = walks[a.i]; a.s = over; }
  }

  /** off, by whichever of the two ways leads farther from it all; with none, down where they are */
  private bolt(a: Person, w: World): void {
    const { who } = a, ways: [Walk, number, 1 | -1, number][] = [];
    if (a.walk) ways.push([a.walk, a.s, 1, a.i], [a.walk, a.s, -1, a.i]);
    else if (who.walks.length) { const b = (a.i + who.walks.length - 1) % who.walks.length; ways.push([who.walks[a.i], 0, 1, a.i], [who.walks[b], who.walks[b].length, -1, b]); }
    a.scared = 1; a.back = false; a.calm = 0; a.t = 0; a.startled = null;
    let best = worst(a.pos, w.danger);
    for (const [walk, s, dir, i] of ways) {
      const d = worst(along(walk, clamp(s + dir * 14, 0, walk.length), { x: 0, y: 0, z: 0 }), w.danger);
      if (d > best) { best = d; a.walk = walk; a.s = s; a.scared = dir; a.i = i; }
    }
  }
  /** at the end of one walk, the next one of the round, if it leads no nearer to it all */
  private onward(a: Person, w: World): boolean {
    const { walks } = a.who, i = (a.i + a.scared + walks.length) % walks.length, next = walks[i], s = a.scared > 0 ? 0 : next.length;
    if (worst(along(next, clamp(s + a.scared * 9, 0, next.length), { x: 0, y: 0, z: 0 }), w.danger) < worst(a.pos, w.danger) - 1) return false;
    a.i = i; a.walk = next; a.s = s;
    return true;
  }
  private turnRound(a: Person, w: World): void {
    const at = (k: number): number => worst(along(a.walk!, clamp(a.s + k * 9, 0, a.walk!.length), { x: 0, y: 0, z: 0 }), w.danger);
    if (at(-a.scared) > at(a.scared) + 2) a.scared = a.scared === 1 ? -1 : 1;
  }

  // A turn at a stall can leave two walkers on top of each other despite
  // their earlier sidesteps. Resolve at walking speed, within the same
  // allowance for a detour, before their velocity and gait are measured.
  private separate(a: Person, on: Vec, b: Vec, dt: number, w: World): void {
    if (Math.abs(on.y - b.y) > 1.25) return;
    const dx = on.x + a.off.x - b.x, dz = on.z + a.off.z - b.z, d2 = dx * dx + dz * dz;
    if (d2 >= SHOULDERS * SHOULDERS || d2 < 1e-10) return;
    const d = Math.sqrt(d2), step = Math.min(1.55 * dt, SHOULDERS - d) / d;
    const x = a.off.x + dx * step, z = a.off.z + dz * step;
    if (x * x + z * z > 1.9 ** 2 || Math.hypot(on.x + x - w.hero.x, on.z + z - w.hero.z) < .8) return;
    if (w.feel(on, on.x + x, on.z + z) === null) return;
    a.off.x = x; a.off.z = z;
  }

  /** Where to stand instead, off the round: out of the hero's way, out of what is kept free, past who comes the other way. */
  private aside(a: Person, on: Vec, way: { x: number; z: number }, pace: number, w: World): void {
    const berth = w.berth ?? ASIDE; let x = 0, z = 0, most = 1.5, round: [number, number] | null = null;
    const passing = a.spot.snug && !a.walk ? [] : [{ pos: w.hero, vel: w.vel }];
    if (w.runs && passing.length) passing.push(w.runs);
    // A shopper pauses at both ends of an aisle. Hold the gap through
    // that turn, keeping vendors and seated people at their own posts.
    if (w.carriers?.length && a.far < 12 && !a.scared && passing.length &&
        (pace || (!a.walk && a.who.walks.length && a.spot.kind === 'stand' && !a.spot.job && !w.posts?.has(a.who.id)))) passing.push(...w.carriers);
    for (const h of passing) {
      if (Math.abs(h.pos.y - on.y) >= 2 || Math.hypot(a.pos.x - h.pos.x, a.pos.y - h.pos.y, a.pos.z - h.pos.z) >= 9) continue;
      const speed = Math.hypot(h.vel.x, h.vel.z);
      // the nearest they come in the next second, each going on as they are; who is quick looks farther ahead
      const rx = on.x - h.pos.x, rz = on.z - h.pos.z, vx = way.x * pace - h.vel.x, vz = way.z * pace - h.vel.z, v2 = vx * vx + vz * vz;
      const t = v2 > 0.01 ? clamp(-(rx * vx + rz * vz) / v2, 0, pace > 2.5 || (pace && speed < STANDS) ? 2 : 1) : 0, cx = rx + vx * t, cz = rz + vz * t, d = Math.hypot(cx, cz);
      if (d < berth) {
        // to the side they have begun on, or are already on; dead ahead, to the side they always take
        let nx = cx / (d || 1), nz = cz / (d || 1), go = berth - d + 0.15;
        // (across the way the hero goes; round one who stands, across their own)
        if (speed > STANDS || pace) {
          const hx = speed > STANDS ? -h.vel.z / speed : -way.z, hz = speed > STANDS ? h.vel.x / speed : way.x, side = cx * hx + cz * hz, gone = a.off.x * hx + a.off.z * hz, s = Math.abs(gone) > 0.2 ? Math.sign(gone) : Math.abs(side) > 0.15 ? Math.sign(side) : a.who.seed % 2 ? 1 : -1;
          // (from the side they would pass on to the side they are to pass on: past him, and not onto him)
          nx = hx * s; nz = hz * s; go = berth + 0.15 - side * s; most = Math.max(most, Math.min(1.9, go));
          // (and if there is no room on that side: past him on the other)
          const far = Math.min(1.9, berth + 0.15 + side * s); round = [-nx * far, -nz * far];
        }
        x += nx * go; z += nz * go;
      }
    }
    if (pace > 0) for (const b of this.up) {
      if (b === a || b.far > FINE || Math.abs(b.pos.x - on.x) > 1.2 || Math.abs(b.pos.z - on.z) > 1.2 || Math.abs(b.pos.y - on.y) > 1.5) continue;
      const bx = on.x + way.x * 0.5 - b.pos.x, bz = on.z + way.z * 0.5 - b.pos.z, d = Math.hypot(bx, bz);
      if (d < 0.85) { const s = Math.sign(bx * -way.z + bz * way.x) || 1; x += -way.z * s * (0.85 - d); z += way.x * s * (0.85 - d); }
    }
    if (!pace) for (const b of w.keep) {
      if (Math.abs(b.y - on.y) > 2.5) continue;
      const kx = on.x - b.x, kz = on.z - b.z, d = Math.hypot(kx, kz);
      if (d < b.r) { const n = d > 0.05 ? d : 1; x += (d > 0.05 ? kx / n : 1) * (b.r - d + 0.2); z += (d > 0.05 ? kz / n : 0) * (b.r - d + 0.2); most = Math.max(4, b.r + 0.5); }
    }
    const l = Math.hypot(x, z);
    if (l < 0.05) { a.want.x = a.want.z = 0; a.asked.x = NaN; return; }
    if (l > most) { x *= most / l; z *= most / l; }
    // is there ground, and no wall? Asked again only when the answer may be another
    const px = on.x + x, pz = on.z + z;
    if (Math.abs(px - a.asked.x) < 0.2 && Math.abs(pz - a.asked.z) < 0.2) return;
    a.asked.x = px; a.asked.z = pz;
    for (const [mx, mz] of round ? [[x, z], [x * 0.6, z * 0.6], round] : [[x, z], [-x, -z], [-z, x], [z, -x]]) if (w.feel(on, on.x + mx, on.z + mz) !== null) { a.want.x = mx; a.want.z = mz; return; }
    a.want.x = a.want.z = 0;
  }
}

const gap = (p: Vec, b: Ball): number => Math.max(0, Math.hypot(p.x - b.x, (p.y - b.y) * 1.6, p.z - b.z) - b.r);
const worst = (p: Vec, all: readonly Ball[]): number => all.reduce((n, b) => Math.min(n, gap(p, b)), Infinity);
const flat = (p: Vec, b: Ball): number => (Math.abs(p.y - b.y) > 3 ? Infinity : Math.hypot(p.x - b.x, p.z - b.z));
const inside = (p: Vec, all: readonly Ball[]): boolean => all.some((b) => Math.hypot(p.x - b.x, p.z - b.z) < b.r && Math.abs(p.y - b.y) < 2.5);
