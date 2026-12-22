// Guards who look for him (row R4). He hears the whistle; they come from round a corner, run to where it happened, and from there on
// they know only what one of them sees or hears. He loses them over a roof, among people, or in a home that likes him. It ends when
// they have not seen him for long enough, when they have him by the collar, or when their time is up; and what is kept of it fits the deed.
//
//   const chase = new Chase(street, { save, clock, purse });
//   chase.begin('theft', { at, dir, of })     somebody has seen it: the whistle goes
//   chase.tick(dt, him)                       once a tick         chase.guards: whom to draw
//   chase.on((h) => …)                        whistles, words, how it ended
//
// Whoever fights them does that in the fight (src/combat): struck() hands them over as foes, fought() says how it went.
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import { M } from '../metrics';
import { readFor } from '../talk/moving';
import { DAY } from '../zone/clock';
import type { GuardsSave } from '../zone/parts/guards';
import { flat, Guard, type Runner } from './guard';
import { DEEDS, EASE, FOES, R, SAYS, trouble, type Deed, type Ease, type When } from './rules';
import type { Street } from './street';

/** quiet: nobody looks for him. fetched: somebody has sent for them, to a door. called: the whistle has gone. hunt: somebody sees him. search: nobody does. held: they have him. fight. behind: they walk him off. leaving: it is over, and they go */
export type Phase = 'quiet' | 'fetched' | 'called' | 'hunt' | 'search' | 'held' | 'fight' | 'behind' | 'leaving';
/** how it ended: he lost them, or went over the edge of their district; they had him; their time was up; it was made good; they had walked him off */
export type End = 'away' | 'left' | 'caught' | 'tired' | 'settled' | 'seen off';
export type Told =
  | { type: 'whistle'; at: Vec; why: 'called' | 'sees' | 'over' } | { type: 'says'; on: When; text: string; at: Vec }
  | { type: 'sees' | 'loses'; guard: number } | { type: 'held'; fine: number; short: boolean; of?: string }
  | { type: 'fight'; foes: { kind: string; at: Vec; facing: number; who: { id: string } }[] } | { type: 'lifts'; shut: boolean } | { type: 'over'; how: End; deed: Deed | null; trouble: number };
export interface ChaseOptions { save: GuardsSave; clock: { readonly now: number }; purse: { coins: number }; phone?: boolean; seed?: number; /** the difficulty he has chosen */ ease?: () => Ease }
/** what they know of where he is: seen or heard there, going that way */
interface Known { at: Vec; dir: Vec | null; t: number; heard: boolean }

/** what is said even over somebody else's words */
const FIRST = new Set<When>(['held', 'struck', 'told', 'sent off', 'fined', 'short']);
const NOWHERE: Vec = { x: 0, y: 0, z: 0 };
export class Chase {
  phase: Phase = 'quiet'; trouble = 0; deed: Deed | null = null;
  guards: Guard[] = [];
  /** s since any of them saw him; s it has gone on */ unseen = 0; lasts = 0;
  /** what is being said, and by whom */ line: { who: string; text: string; at: Vec } | null = null;
  protected last: Known | null = null;
  private of: string | undefined; private home: Vec | null = null; private t = 0; private due = 0; private wants = 0; private rest = 0; private left = 0; private told = 0; private n = 0; private look = 0; private quiet = 0;
  private readonly hear: ((h: Told) => void)[] = []; private readonly dice: Rng; private readonly turns = new Map<When, number>(); private readonly quietFor = new Map<When, number>();
  /** the first of them has been where it happened */ private begun = false;
  private beat: readonly Vec[] = []; private shut = false;

  constructor(readonly street: Street, private readonly o: ChaseOptions) { this.dice = new Rng(o.seed ?? 11); }
  on(f: (h: Told) => void): this { this.hear.push(f); return this; }
  private tell(h: Told): void { for (const f of this.hear) f(h); }
  /** somebody looks for him */
  get on_(): boolean { return this.phase === 'called' || this.phase === 'hunt' || this.phase === 'search'; }
  private get ease(): readonly [number, number, number] { return EASE[this.o.ease?.() ?? 'normal']; }
  /** s they look for him unseen; and s until they give up, if nobody sees him again */
  get patience(): number { return trouble(this.trouble).unseen * this.ease[2]; }
  get gives(): number { return this.on_ ? Math.max(0, this.patience - this.unseen) : 0; }
  /** do they know his face? */
  get known(): boolean { const w = this.o.save.wanted; return !!w && this.o.clock.now < w.until; }

  private say(on: When, by?: Vec, again = 6): void {
    if (this.t < (this.quietFor.get(on) ?? 0) || (this.line && this.left > 0.8 && !FIRST.has(on))) return;
    const all = SAYS.filter((s) => s.on === on), k = this.turns.get(on) ?? this.dice.int(0, all.length - 1), { text, who = 'Guard' } = all[k % all.length], at = by ?? this.guards[0]?.pos ?? NOWHERE;
    this.turns.set(on, k + 1); this.quietFor.set(on, this.t + again); this.line = { who, text, at }; this.left = readFor(text); this.tell({ type: 'says', on, text, at });
  }

  // ---- how it begins
  /** Somebody has seen what he did, there, and saw him go that way. More of it makes it worse, never less */
  begin(deed: Deed, o: { at: Vec; dir?: Vec | null; of?: string; /** these are here already */ here?: readonly { pos: Vec; facing: number }[] }): void {
    if (this.rest > 0 || this.phase === 'fight') return;
    const fresh = !this.on_, worse = DEEDS[deed] > this.trouble || fresh; if (fresh) { this.lasts = 0; this.begun = false; }
    if (worse) { this.trouble = DEEDS[deed]; this.deed = deed; } this.of = o.of ?? this.of; this.home = null; this.unseen = 0;
    this.last = { at: { ...o.at }, dir: o.dir ?? null, t: this.t, heard: false };
    for (const h of o.here ?? []) this.add(h.pos, h.facing); for (const g of this.guards) { g.does = 'comes'; g.halt(); }
    const t = trouble(this.trouble); this.wants = this.o.phone ? t.phone : t.guards; this.due = this.guards.length ? Math.min(this.due, 0) : R.calls;
    if (t.lifts && !this.shut) { this.shut = true; this.tell({ type: 'lifts', shut: true }); }
    this.phase = 'called'; this.tell({ type: 'whistle', at: { ...o.at }, why: 'called' }); if (!this.guards.length) this.say('called', { ...o.at });
  }
  /** two of them on their round, from place to place, who know a face when they have been told of it */
  round(posts: readonly Vec[]): void { this.beat = posts; for (let i = this.guards.length; i < 2; i++) { const g = this.add(posts[i % posts.length], 0); g.does = 'round'; } }
  /** they have put him out, and walk behind him until he is well away */
  behind(here: readonly { pos: Vec; facing: number }[], door: Vec): void { if (this.on_ || this.phase === 'fight') return; this.guards = this.guards.filter((g) => g.does !== 'comes'); for (const h of here) this.add(h.pos, h.facing); this.phase = 'behind'; this.lasts = 0; this.home = { ...door }; for (const g of this.guards) { g.does = 'behind'; g.halt(); } this.say('walks behind'); }
  /** somebody has run for them: two come to that door, and it is not a chase yet */
  fetch(door: Vec): void { if (this.phase !== 'quiet' && this.phase !== 'leaving') return; this.phase = 'fetched'; this.home = { ...door }; this.last = { at: { ...door }, dir: null, t: this.t, heard: false }; this.wants = 2; this.due = 0.8; for (const g of this.guards) { g.does = 'comes'; g.halt(); } }
  unfetch(): void { if (this.phase === 'fetched') this.send([]); }
  /** those who have come to that door, when both are there; from then on they are somebody else's to move */
  take(door: Vec): { pos: Vec; facing: number; seed: number }[] | null {
    if (this.phase !== 'fetched' || this.guards.length < 2 || this.guards.some((g) => flat(g.pos, door) > 1.5 || Math.abs(g.pos.y - door.y) > 1.5 || g.walks)) return null;
    const all = this.guards.map((g) => ({ pos: { ...g.pos }, facing: g.facing, seed: g.who.seed })); this.guards = []; this.phase = 'quiet'; this.home = this.last = null; return all;
  }
  /** nothing to do here: they go back to where they came from */
  send(here: readonly { pos: Vec; facing: number }[]): void { if (this.on_ || this.phase === 'fight') return; for (const h of here) this.add(h.pos, h.facing); this.phase = this.guards.length ? 'leaving' : 'quiet'; this.home = this.last = null; this.wants = 0; for (const g of this.guards) { g.halt(); g.does = this.beat.length ? 'round' : 'off'; } }
  /** it was given back, or paid for */
  settle(): void { if (this.on_ || this.phase === 'behind') this.over('settled'); if (this.trouble <= 1) this.o.save.wanted = null; }
  private add(at: Vec, facing: number): Guard { const g = new Guard(this.n++, at, this.street, facing); g.does = 'comes'; this.guards.push(g); return g; }

  // ---- how it ends
  /** they keep his face in mind, for as long as the deed is worth: the longer of two */
  private knows(deed: Deed, bad: number): void {
    const { save, clock } = this.o, until = clock.now + trouble(bad).days * DAY;
    if (!save.wanted || until >= save.wanted.until) save.wanted = { deed, trouble: bad, at: clock.now, until, ...(this.of && { of: this.of }) };
  }
  private over(how: End): void {
    const { save } = this.o, { deed } = this, bad = this.trouble;
    if (how === 'caught') { save.caught++; if (trouble(bad).fine !== null || !deed) save.wanted = null; else this.knows(deed, bad); }
    else if (deed && (how === 'away' || how === 'left' || how === 'tired')) { save.away++; this.knows(deed, bad); }
    if (how === 'tired') { this.rest = R.rest; this.say('tired'); } else if (how === 'away' || how === 'left') this.say('gives up'); else if (how === 'seen off') this.say('seen off');
    if (how !== 'caught' && how !== 'seen off' && this.guards.length) this.tell({ type: 'whistle', at: { ...this.guards[0].pos }, why: 'over' });
    if (this.shut) { this.shut = false; this.tell({ type: 'lifts', shut: false }); }
    this.phase = this.guards.length ? 'leaving' : 'quiet'; this.trouble = 0; this.deed = null; this.of = undefined; this.last = null; this.due = this.wants = this.unseen = this.told = 0; this.home = null;
    for (const g of this.guards) { g.halt(); g.sure = 0; g.sees = false; g.does = this.beat.length ? 'round' : 'off'; }
    this.tell({ type: 'over', how, deed, trouble: bad });
  }
  private hold(g: Guard): void {
    const { purse } = this.o, due = trouble(this.trouble).fine, fine = Math.min(purse.coins, due ?? purse.coins), short = due !== null && purse.coins < due;
    purse.coins -= fine; this.phase = 'held'; this.quiet = 0; for (const x of this.guards) x.halt(); this.say('held', g.pos, 0); this.tell({ type: 'held', fine, short, ...(this.of && { of: this.of }) }); this.told = short ? 1 : 0;
  }

  // ---- when it comes to blows
  /** He has struck at one of them. They are foes from now on, until fought() says how it went */
  struck(g: Guard): void {
    if (this.phase === 'fight') return; const at = { ...g.pos }; if (!this.on_) this.lasts = 0;
    if (this.trouble < DEEDS.blows) { this.trouble = DEEDS.blows; this.deed = 'blows'; }
    const kinds = FOES[String(this.trouble)], near = this.guards.filter((x) => Math.hypot(x.pos.x - at.x, x.pos.y - at.y, x.pos.z - at.z) < 12);
    this.say('struck', at, 0); this.last = { at, dir: null, t: this.t, heard: false }; this.phase = 'fight'; this.guards = this.guards.filter((x) => !near.includes(x)); for (const x of this.guards) { x.does = 'comes'; x.halt(); }
    this.tell({ type: 'fight', foes: near.map((x, i) => ({ kind: kinds[i % kinds.length], at: { ...x.pos }, facing: x.facing, who: { id: x.who.id } })) });
  }
  /** won: they lie there, and in a while more of them come. lost: they have him. fled: he has run from the fight, and they look for him from there */
  fought(how: 'won' | 'lost' | 'fled', at: Vec, left: readonly { pos: Vec; facing: number }[] = []): void {
    if (this.phase !== 'fight') return; this.phase = 'search'; const { save } = this.o;
    if (how === 'lost') { for (const h of left) this.add(h.pos, h.facing); const g = this.guards[0] ?? this.add(at, 0); this.hold(g); return; }
    if (how === 'won') { save.beat++; const deed: Deed = this.trouble > 1 && save.beat ? 'squad' : 'blows'; this.trouble = 0; this.begin(deed, { at }); this.due = R.again; return; }
    this.begin(this.deed ?? 'blows', { at, here: left });
  }

  // ---- one tick
  /** what they know, from what one of them has seen or heard. Nothing else ever says where he is */
  protected learn(him: Runner, heard: boolean): void {
    const v = Math.hypot(him.vel.x, him.vel.z), off = heard ? R.ears : 0, a = this.dice.next() * 6.283;
    this.last = { at: { x: him.pos.x + Math.cos(a) * off, y: him.pos.y, z: him.pos.z + Math.sin(a) * off }, dir: !heard && v > 0.8 ? { x: him.vel.x / v, y: 0, z: him.vel.z / v } : this.last?.dir ?? null, t: this.t, heard };
  }
  tick(dt: number, him: Runner): void {
    this.t += dt; this.rest = Math.max(0, this.rest - dt); if (this.line && (this.left -= dt) <= 0) this.line = null;
    const { phase, guards, street } = this; if (phase === 'fight') { for (const g of guards) g.walk(dt, this.t, R.search, guards, him, null); return; }
    if (phase === 'held') { this.quiet += dt; for (const g of guards) g.walk(dt, this.t, R.walk, guards, him, him.pos); if (this.quiet > R.held) { this.say(this.told ? 'short' : 'fined', undefined, 0); this.over('caught'); } return; }
    if (this.on_ || phase === 'behind') this.lasts += dt;
    if ((this.on_ || phase === 'fetched') && this.guards.length < this.wants && (this.due -= dt) <= 0) this.comes(him);

    // ---- what they see and hear: each of them looks every third tick
    const room = street.o.home?.(him.pos) ?? null, crowd = this.crowded(him), turn = this.look++ % 3, cares = this.rest <= 0 && (this.on_ || this.known);
    if (cares) for (const g of guards) {
      if (g.does !== 'behind' && g.n % 3 === turn && (this.on_ || flat(g.pos, him.pos) < R.knows) && g.watch(dt * 3, him, crowd, !!room && (room.likes === true || (room.likes === null && flat(g.pos, him.pos) > 3)), this.ease[1])) {
        this.tell({ type: 'sees', guard: g.n });
        if (!this.on_) { const w = this.o.save.wanted!; this.trouble = w.trouble; this.deed = w.deed as Deed; this.of = w.of; this.lasts = 0; const t = trouble(w.trouble); this.wants = Math.max(guards.length, this.o.phone ? t.phone : t.guards); this.due = R.calls; for (const x of guards) { x.does = 'comes'; x.halt(); } this.say('knows', g.pos); } else this.say('sees', g.pos, 9);
        if (this.phase !== 'hunt') this.tell({ type: 'whistle', at: { ...g.pos }, why: 'sees' }); this.phase = 'hunt';
      }
      if (this.on_ && !g.sees && g.hears(him) && !room && (!this.last || this.t - this.last.t > 1)) { this.learn(him, true); this.say('hears', g.pos, 14); for (const x of guards) if (x.does === 'stands' || x.does === 'looks') x.does = 'comes'; }
    }
    const seer = guards.find((g) => g.sees && g.lost < R.keeps);
    if (this.on_) {
      if (seer) { this.unseen = 0; this.begun = true; if (seer.lost === 0) this.learn(him, false); }
      else {
        // (the time runs from when the first of them is where it happened, not while they are still on their way)
        this.begun ||= !this.last || guards.some((g) => flat(g.pos, this.last!.at) < 4 || g.does !== 'comes' || g.below); if (this.begun) this.unseen += dt * (room?.likes ? R.home : 1); if (this.phase === 'hunt') { this.phase = 'search'; this.tell({ type: 'loses', guard: 0 }); this.say(crowd ? 'crowd' : 'loses'); this.home = room ? { ...room.door } : null; for (const g of guards) g.does = 'comes'; } }
      // (a home that does not like him sends for them: that is how they know, and not before)
      if (room && room.likes === false) { if ((this.told += dt) > R.told) { this.told = -4; this.last = { at: { ...him.pos }, dir: null, t: this.t, heard: false }; this.say('told', room.door); for (const g of guards) if (!g.sees) g.does = 'comes'; } } else if (this.told > 0) this.told = 0;
    }
    guards.forEach((g, i) => this.act(g, i, dt, him)); this.goes(him);
    if (this.on_) {
      const near = guards.find((g) => g.near > R.holds); if (near) { this.hold(near); return; }
      if (street.o.within && !street.o.within(him.pos)) { this.over('left'); return; }
      if (this.lasts > R.most) this.over('tired'); else if (this.unseen > this.patience) this.over('away');
    } else if (phase === 'behind' && (this.lasts > R.after || flat(him.pos, this.home!) > R.off)) this.over('seen off');
    if (this.phase === 'leaving' && !this.guards.some((g) => g.does === 'off')) this.phase = 'quiet';
  }
  /** as many round him as hide one, and he goes no faster than they */
  crowded(him: Runner): boolean {
    if (Math.hypot(him.vel.x, him.vel.z) > M.walkSpeed * 1.15 || !this.street.o.crowd) return false; let n = 0;
    for (const p of this.street.o.crowd()) if (Math.abs(p.y - him.pos.y) < 1.5 && flat(p, him.pos) < R.near && ++n >= R.crowd) return true;
    return false;
  }
  /** the next one, from the nearest place that he cannot see and that has a way here */
  private comes(him: Runner): void {
    const { street } = this, to = this.last!.at; this.due = 0.5;
    const from = street.o.posts.filter((p) => flat(p, him.pos) > R.far || Math.abs(p.y - him.pos.y) > 5).sort((a, b) => Math.hypot(a.x - to.x, (a.y - to.y) * 3, a.z - to.z) - Math.hypot(b.x - to.x, (b.y - to.y) * 3, b.z - to.z));
    const at = from.find((p) => !this.guards.some((g) => flat(g.pos, p) < 1 && Math.abs(g.pos.y - p.y) < 2) && !street.shows(p, him)); if (!at) return;
    this.add(at, Math.atan2(to.x - at.x, to.z - at.z)); this.due = this.guards.length % 2 ? 0.7 : 1.6;
  }
  /** whoever is back where he came from goes out of the world there, when nobody is looking */
  private goes(him: Runner): void { this.guards = this.guards.filter((g) => !(g.does === 'off' && g.goal && g.there && !this.street.shows(g.pos, him))); }

  private act(g: Guard, i: number, dt: number, him: Runner): void {
    const { last, guards, t } = this, step = (pace: number, face: Vec | null = null): void => g.walk(dt, t, pace, guards, him, face);
    if (g.does === 'behind') { const d = flat(g.pos, him.pos); if (d > R.behind + i * 0.8 && flat(him.pos, this.home!) < R.off) g.to({ ...him.pos }); else g.halt(); step(R.walk * 1.25, him.pos); return; }
    if (g.does === 'round') { if (!g.goal || g.there) { if ((g.stood += dt) > 3 || !g.goal) { const k = this.beat.findIndex((p) => g.goal && flat(p, g.goal) < 0.5 && Math.abs(p.y - g.goal.y) < 1); g.to(this.beat[(k + 1 + (k < 0 ? i : 0)) % this.beat.length]); } } step(R.walk); return; }
    if (g.does === 'off') { if (!g.goal || (g.there && (g.stood += dt) > 5)) { const all = this.street.o.posts, by = [...all].sort((a, b) => Math.hypot(a.x - g.pos.x, (a.y - g.pos.y) * 3, a.z - g.pos.z) - Math.hypot(b.x - g.pos.x, (b.y - g.pos.y) * 3, b.z - g.pos.z)); g.to(by.find((p) => flat(p, g.pos) > 3 && flat(p, him.pos) > R.far && !this.street.shows(p, him)) ?? by[i % by.length]); } step(R.walk); return; }
    if (!last) { step(R.walk); return; }
    if (this.phase === 'fetched') { const from = Math.atan2(g.pos.x - last.at.x, g.pos.z - last.at.z); if (!g.goal || flat(g.goal, last.at) > 1.6) g.to({ x: last.at.x + Math.sin(from) * i * 0.9, y: last.at.y, z: last.at.z + Math.cos(from) * i * 0.9 }); step(R.fetched, last.at); return; }
    // ---- somebody sees him: the first two run at him, the others to where he is going
    if (this.phase === 'hunt') {
      g.does = 'runs'; const a = (i * 2.4) + 0.6, lead = last.dir && i > 1 ? Math.min(7, flat(g.pos, last.at) * 0.4) : 0, aside = i > 1 ? 1.6 : 0;
      g.to({ x: last.at.x + (last.dir?.x ?? 0) * lead + Math.cos(a) * aside, y: last.at.y, z: last.at.z + (last.dir?.z ?? 0) * lead + Math.sin(a) * aside });
      const d = flat(g.pos, him.pos), here = g.sees && Math.abs(him.pos.y - g.pos.y) < 1.1; g.near = here && d < R.hand && Math.hypot(him.vel.x, him.vel.z) < R.fast ? g.near + dt : 0;
      if (g.below && g.there) this.say('below', g.pos, 20); // (he is above them: they stand back far enough to look up at him)
      const up = last.at.y - g.pos.y; if (g.below && up > 1.5) g.up = t + 1; if (up > 1.5 && g.up > t && g.sees && d < up * 1.3 + 1) { this.say('below', g.pos, 20); step(0, last.at); return; }
      step(here && d < 0.8 ? 0 : R.run * this.ease[0], g.there ? last.at : null); return;
    }
    // ---- nobody does: to where he was, and from there all over the place
    g.near = 0;
    if (g.does === 'runs') g.does = 'comes';
    if (g.does === 'comes') {
      const on = last.dir && !last.heard ? 1 + i * 2.5 : i * 1.2; g.to({ x: last.at.x + (last.dir?.x ?? 0) * on, y: last.at.y, z: last.at.z + (last.dir?.z ?? 0) * on });
      if (this.home && i === 0) g.to(this.home); step(R.run * this.ease[0]);
      if (g.there || flat(g.pos, last.at) < 1.2) { g.does = this.home && i === 0 ? 'door' : 'stands'; if (g.does === 'door') { this.say('sent off', this.home!, 20); this.home = null; } if (g.below) this.say('below', g.pos, 20); g.halt(); g.stood = 0; } return;
    }
    if (g.does === 'stands' || g.does === 'door') { step(R.search); if ((g.stood += dt) > R.stands * (g.does === 'door' ? 2.5 : 1)) { g.does = 'looks'; this.next(g, i); } return; }
    if (g.there) { g.does = 'stands'; g.halt(); g.stood = 0; } step(R.search);
  }
  /** Somewhere round where he was, each to his own side, wider with every second; and rather the way he went */
  private next(g: Guard, i: number): void {
    const { last, street } = this; if (!last) return; const wide = R.round + R.wider * (this.t - last.t), n = Math.max(1, this.guards.length), ahead = last.dir ? Math.atan2(last.dir.z, last.dir.x) : 0;
    for (let k = 0; k < 6; k++) {
      const a = ahead + (((i + 0.5) / n) - 0.5) * 6.283 + (this.dice.next() - 0.5) * 2, r = wide * (0.35 + this.dice.next() * 0.65);
      const p = street.nav.nearest({ x: last.at.x + Math.cos(a) * r, y: last.at.y, z: last.at.z + Math.sin(a) * r }, 2); if (p && flat(p, g.pos) > 2 && (street.nav.trip ? street.nav.trip(g.pos, p) : true)) { g.to(p); return; }
    }
    g.does = 'stands';
  }
}
