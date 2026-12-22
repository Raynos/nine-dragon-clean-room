// One home, with its people, its things and what they remember of him (row R3). The clock says who is in; he walks in, and they answer.
// What he does next decides the rest: he goes, sits down, stands still, takes something, puts it back, pays, or fights.
//
//   const house = new House('dentist', { days, clock, neighbours, purse, frame });
//   house.tick(dt, him)      once a tick, inside or not
//   house.on((h) => …)       what has happened. house.line: what is being said. house.asking: the button. house.folk: whom to draw
//
// The guards come to the door, put him out and take back what is not his. With `watch` (src/guards/door.ts) they come from round a
// corner on their own feet, and go after him when he is off with it; without, they are here when their time is up, and leave again.
import type { Vec } from '../core/hook';
import { M } from '../metrics';
import { Asking, type Ask, type Hands } from '../play/ask';
import { way as wayOf, type Sheet } from '../plan/rooms/sheet';
import type { Days, Where } from '../residents/day';
import type { Person } from '../residents/residents';
import type { Dye } from '../town/clothes';
import { readFor } from '../talk/moving';
import { DAY, type Clock } from '../zone/clock';
import { stranger, type Memory, type Neighbours, type Taken } from '../zone/parts/neighbours';
import { Folk, into, out, type Frame } from './folk';
import { answerOf, G, GUARDS, HOMES, owed, peopleOf, wary, type Answer, type Flat, type Home, type Owned, type Owner, type Say } from './homes';

export interface Him { pos: Vec; /** m/s over the ground */ speed: number; hands: Hands; /** he pushes the stick */ moves: boolean; /** he has struck out in here */ struck?: boolean; /** somebody fights him, or he lies there: nobody minds him as they would a guest */ fights?: boolean }
export type Happened =
  | { type: 'enters'; empty: boolean } | { type: 'answer'; answer: Answer } | { type: 'leaves' } | { type: 'woke' } | { type: 'back'; who: string }
  | { type: 'says'; say: Line } | { type: 'took' | 'gave'; thing: Owned; seen: boolean } | { type: 'paid'; coins: number }
  | { type: 'sat' } | { type: 'drank'; heals: number } | { type: 'secret' }
  | { type: 'guards'; how: 'called' | 'here' | 'gone'; ran: boolean } | { type: 'thrownOut'; to: Vec } | { type: 'fight'; foes: { kind: string; at: Vec; facing: number; /** the body they had while they sat */ who: { id: string } }[] };
export interface Line { who: string; text: string; voice: boolean }
/** the guards outside, as a home knows them: it sends for them, and says what became of him */
export interface Watch {
  fetch(door: Vec, id: string): void; /** not wanted after all */ off(): void;
  /** Those who stand at the door by now: they are the house's from here on. Null: not there yet */ take(door: Vec): { pos: Vec; facing: number; seed: number }[] | null;
  /** they are outside again, and he is not their business (behind him) or is (after him: he has something from here) */ free(how: 'behind' | 'after' | 'off', here: { pos: Vec; facing: number }[], door: Vec, dir: Vec | null, id: string): void;
}
export interface HouseOptions { /** guards who walk the streets */ watch?: Watch; days: Days; clock: Clock; neighbours: Neighbours; purse: { coins: number }; frame: Frame; sheet: Sheet; home?: Home }
/** calm: nobody minds him. asleep, empty: nobody has noticed. The four answers. caught: a guard is on the way. guards: they are here */
export type Mood = 'calm' | 'empty' | 'asleep' | Answer | 'caught' | 'guards';

const PRESS = { take: { button: 'interact', how: 'hold', secs: 0.5, say: 'Take' }, back: { button: 'interact', say: 'Put it back' }, give: { button: 'interact', say: 'Give it back' }, pay: { button: 'interact', how: 'hold', secs: 0.7, say: 'Pay' }, sit: { button: 'interact', say: 'Sit' }, drink: { button: 'interact', how: 'hold', secs: 0.8, say: 'Drink' }, knock: { button: 'interact', how: 'knock', times: 2, say: 'Knock' } } as const satisfies Record<string, Ask>;
type Pressed = keyof typeof PRESS;
interface Offer { what: Pressed; about: string; near: number; thing?: Owned; act(): void }
/** the guards' cloth: dark, with a pale edge */
const UNIFORM: Dye = { coat: [0.02, 0.028, 0.045], trim: [0.3, 0.27, 0.18], legs: [0.014, 0.016, 0.022] };
const far = (a: Flat, b: Flat): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** how near he has to be to something, and to somebody (m); the clock was moved, and nobody walks there (s) */
const REACH = 1.25, HAND = 1.7, JUMP = 2, DEEP = 0.35, /** m in one tick: nobody walks that */ MOVED = 5;

export class House {
  readonly home: Home; readonly folk: Folk[]; readonly guards: Folk[] = [];
  mood: Mood = 'calm'; inside = false; line: Line | null = null; asking: Asking | null = null; /** what the button is about */ about = '';
  /** he sits there */ seat: { at: Vec; facing: number; high: number } | null = null;
  /** seconds until the guards are here, or null */ coming: number | null = null;
  fighting = false;
  private readonly people: readonly Person[]; private readonly hear: ((h: Happened) => void)[] = [];
  private t = 0; private noise = 0; private quiet = 0; private still = 0; private knocks = Infinity; private last = NaN; private wait = 0; private gives: 'cup' | 'full' | null = null; private poured = 0;
  private noticed = false; private gone = Infinity; private warned = false; private queue: Say[] = []; private left = 0; private offered: Offer | null = null; private struck = false; private guardsOut = 0; private beside = 0;
  private readonly wide: number; private readonly deep: number; /** just inside the door, just outside it, and down the lane from there, one way and the other */ private readonly step: Flat; private readonly mat: Flat; private readonly lane: readonly [Flat, Flat];

  constructor(readonly id: string, private readonly o: HouseOptions) {
    this.home = o.home ?? HOMES[id]; this.people = peopleOf(this.home); this.folk = this.home.people.map((p) => new Folk(p, o.frame, this.home.way));
    const rows = o.sheet.plan[0].split('\n'), w = wayOf(o.sheet.doors[0])!, mid = (w.lo + w.hi) / 2, side = w.line < 0.5 ? -1 : 1, put = (d: number, a = 0): Flat => (w.ax === 'x' ? [w.line + side * d, mid + a] : [mid + a, w.line + side * d]);
    this.wide = rows[0].length; this.deep = rows.length; this.step = put(-0.5); this.mat = put(1); this.lane = [put(1.1, 7), put(1.1, -7)];
  }
  on(f: (h: Happened) => void): this { this.hear.push(f); return this; }
  private tell(h: Happened): void { for (const f of this.hear) f(h); }
  get memory(): Memory { return this.o.neighbours[this.id] ??= stranger(); }
  private get now(): number { return this.o.clock.now; }
  /** what is still in its place */
  get things(): Owned[] { const m = this.memory, held = new Set(m.taken.map((t) => t.id)); return this.home.owned.filter((x) => !held.has(x.id) && !(x.id in m.gone && this.now - m.gone[x.id] < G.mended * DAY)); }
  /** everybody there is to draw: the people, and the guards */
  get all(): Folk[] { return [...this.folk, ...this.guards].filter((f) => f.here); }
  get door(): Vec { return out(this.o.frame, this.mat[0], this.mat[1]); }
  world(p: Flat, y = 0): Vec { return out(this.o.frame, p[0], p[1], y); }

  // ---- who is in, by the clock
  private where(i: number): Where { return this.o.days.where(this.people[i], this.o.clock); }
  private byClock(jump: boolean): void {
    const m = this.memory, shut = m.beaten !== null && this.now - m.beaten < G.empties * DAY, visit = this.inside || this.coming !== null || this.mood === 'guards';
    this.folk.forEach((f, i) => {
      if (this.fighting) return; if (shut) { f.here = f.away = false; return; }
      const p = this.home.people[i], w = this.where(i), home = w.inside && w.hour.at === this.id, spot = w.hour.do === 'sleeps' ? p.sleep! : p.work;
      if (jump) { f.away = false; f.watch = null; if (home) { f.put(spot); f.asleep = w.hour.do === 'sleeps'; } else f.here = false; return; }
      if (f.away || f.walks) return;
      if (home && !f.here) { f.at = this.mat; if (this.inside && this.mood !== 'guards') this.returns(f, p); else f.go(spot, 1, w.hour.do === 'sleeps' ? () => { f.asleep = true; } : null); }
      // (whoever has him in the room does not go to work)
      else if (!home && f.here && !visit) f.leave([this.mat]);
      else if (home && f.here && !visit && this.mood === 'calm' && f.asleep !== (w.hour.do === 'sleeps')) f.go(spot, 1, w.hour.do === 'sleeps' ? () => { f.asleep = true; } : null);
    });
  }
  /** back to what the hour has them do */
  private settle(): void { this.folk.forEach((f, i) => { f.watch = null; if (!f.here || f.away) return; const w = this.where(i), sleeps = w.hour.do === 'sleeps' && w.inside; f.go(sleeps ? this.home.people[i].sleep! : this.home.people[i].work, 1, sleeps ? () => { f.asleep = true; } : null); }); }
  private get awake(): Folk[] { return this.folk.filter((f) => f.here && !f.asleep && !f.away); }

  // ---- words
  private say(on: string, now = false): void {
    if (this.scared !== null) return;
    const all = this.home.says.filter((s) => s.on === on); if (!all.length) return;
    // (whoever is there says it; the first time the first, the next time the next)
    const here = all.filter((s) => this.folk.some((f) => f.owner.id === s.who && f.here)), from = here.length ? here : all, s = from[Math.max(0, this.memory.met - 1) % from.length];
    if (now) { this.queue = []; this.left = 0; } this.queue.push(s);
  }
  private speak(l: Line): void { this.line = l; this.left = readFor(l.text); this.tell({ type: 'says', say: l }); }
  /** not another word: he is elsewhere */
  hush(): void { this.line = null; this.queue = []; this.left = 0; }
  private talk(dt: number): void {
    if ((this.left -= dt) > 0) return; const s = this.queue.shift(); if (!s) { this.line = null; return; }
    this.speak({ who: this.home.people.find((p) => p.id === s.who)!.name, text: s.text, voice: !!s.voice });
  }

  // ---- how they answer
  private become(mood: Mood): void { this.mood = mood; this.t = 0; this.warned = false; if (mood === 'tea') this.gives = 'cup'; }
  private answer(k: { asleep?: boolean; caught?: boolean }): void {
    const m = this.memory, knocked = this.knocks < G.knocked, a = answerOf(this.home.temper, m, { ...k, knocked, now: this.now }), theirs = owed(m) > 0, lost = m.taken.some((t) => t.missed && !t.seen);
    this.noticed = true; this.tell({ type: 'answer', answer: a }); for (const f of this.awake) f.watch = this.step;
    const caught = k.caught && m.taken.some((t) => t.at >= this.now - this.gone);
    if (caught) { this.saw(); return; }
    const word = theirs ? 'thief' : lost ? 'missed' : k.caught ? 'back' : k.asleep ? 'woken' : a === 'out' && wary(m, this.now) ? 'wary' : knocked && this.home.temper === 'out' ? null : a === 'hide' && this.cornered ? 'cornered' : 'enter'; if (word) this.say(word);
    if (a === 'fight') { this.become('fight'); return; }
    if (theirs) { this.become('caught'); this.call(false); return; }
    if (a === 'hide' && k.caught) { this.become('caught'); this.call(false); return; }
    this.become(a); if (a === 'hide') this.hides();
  }
  /** he stands between them and where they hide */
  private get cornered(): boolean { return this.folk.some((f, i) => { const h = this.home.people[i].hide; return !!h && f.here && !f.away && !f.asleep && f.stuck(h.at, this.him!); }); }
  private hides(): void { this.folk.forEach((f, i) => { const h = this.home.people[i].hide; if (h && f.here && !f.away && !f.asleep) f.go(h, 1.6, () => { f.hidden = true; f.job = 'duck'; }); }); }
  /** somebody has come home, and he is in the room */
  private returns(f: Folk, p: Owner): void {
    if (this.scared) { f.leave([this.mat, this.lane[0]], 1.8); return; }
    this.tell({ type: 'back', who: p.id }); f.away = false;
    if (this.mood === 'empty' || this.mood === 'asleep') { f.go({ at: this.step, face: 0 }, 1); this.answer({ caught: true }); } else { f.go(p.work); f.watch = this.step; }
  }
  /** they know that it was him */
  private saw(): void {
    const m = this.memory; for (const t of m.taken) if (!t.seen) { t.seen = t.missed = true; m.thefts++; }
    this.noticed = true; this.say('theft', true);
    if (this.home.temper === 'fight') this.become('fight'); else { this.become('caught'); this.call(false); }
  }
  /** Somebody runs for the guards; when he stands in the way, or they are alone and blind, they shout */
  private call(words = true): void {
    if (this.coming !== null || this.mood === 'guards') return;
    const up = this.awake, him = this.him!, may = up.filter((f) => !f.owner.hears && (up.length > 1 || f.owner.kind === 'child') && !f.stuck(this.mat, him)), f = may[may.length - 1];
    this.coming = f ? G.quick : G.slow; if (words) this.say('guards', true); else this.say('guards');
    if (f) { f.away = true; f.watch = null; f.rise(); f.leave([this.mat, this.lane[0]], 2.2); }
    this.o.watch?.fetch(this.world(this.mat), this.id); this.tell({ type: 'guards', how: 'called', ran: !!f });
  }
  private callOff(): void { if (this.coming === null) return; this.coming = null; this.o.watch?.off(); this.tell({ type: 'guards', how: 'gone', ran: false }); this.comeHome(); }
  private comeHome(): void { this.folk.forEach((f) => { if (f.away && !this.fighting) { f.away = false; if (!f.here) f.at = this.mat; } }); }

  // ---- his hands
  private sees(f: Folk, him: Flat): boolean {
    if (f.asleep || f.hidden || f.away || !f.here) return false; const d = far(f.at, him);
    if (f.owner.hears) return d < f.owner.hears || this.quiet < 0.5;
    if (d < G.beside || (f.watch && d < G.sees)) return true; const a = Math.atan2(him[0] - f.at[0], him[1] - f.at[1]) - f.turned; return d < G.sees && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < G.wide * Math.PI / 180;
  }
  private take(x: Owned): void {
    const m = this.memory, him = this.him!, free = m.beaten !== null && this.now - m.beaten < G.empties * DAY;
    if (x.coins) this.o.purse.coins += x.worth;
    // (what beaten men leave on the table is nobody's)
    if (free) { m.gone[x.id] = this.now; this.tell({ type: 'took', thing: x, seen: false }); return; }
    const seen = this.folk.some((f) => this.sees(f, him)); m.taken.push({ id: x.id, worth: x.worth, at: this.now, seen: false, missed: false }); this.tell({ type: 'took', thing: x, seen });
    if (seen) this.saw(); else if (this.folk.some((f) => f.asleep && far(f.at, him) < 1.8)) this.noise += G.taking;
  }
  private restore(all: readonly Taken[]): void { const m = this.memory; for (const t of all) { const x = this.home.owned.find((y) => y.id === t.id); m.taken.splice(m.taken.indexOf(t), 1); if (x) { if (x.coins) this.o.purse.coins = Math.max(0, this.o.purse.coins - x.worth); this.tell({ type: 'gave', thing: x, seen: t.seen }); } } }
  private give(all: readonly Taken[]): void {
    const m = this.memory, seen = all.some((t) => t.seen), missed = all.some((t) => t.missed), quiet = !seen && !missed && !this.folk.some((f) => this.sees(f, this.him!)); this.restore(all); if (quiet) return;
    if (seen) { m.settled = this.now; this.say('gave', true); this.callOff(); if (this.home.temper === 'fight') return; this.become('out'); return; }
    // (he need not have said where it was)
    this.say('honest', true); if (this.home.temper !== 'fight') this.become(this.home.seat ? 'tea' : 'calm');
  }
  private pay(): void {
    const m = this.memory, coins = owed(m) * G.times; this.o.purse.coins -= coins; for (const t of m.taken.filter((x) => x.seen)) { m.taken.splice(m.taken.indexOf(t), 1); m.gone[t.id] = this.now; }
    m.settled = this.now; this.tell({ type: 'paid', coins }); this.say('paid', true); this.callOff(); if (this.home.temper !== 'fight') this.become('out');
  }
  private offers(him: Flat): Offer | null {
    const m = this.memory, all: Offer[] = [], add = (what: Pressed, about: string, near: number, act: () => void, thing?: Owned): void => { all.push({ what, about, near, act, thing }); };
    if (this.seat) return this.gives === 'full' && this.poured > 1.4 ? { what: 'drink', about: '', near: 0, act: () => this.drinks() } : null;
    if (!this.inside) { const d = far(him, this.mat); return this.mood === 'calm' && this.knocks > G.knocked && d < 0.9 && this.coming === null ? { what: 'knock', about: '', near: d, act: () => this.knock() } : null; }
    if (this.mood === 'fight') return null;
    const { seat } = this.home; if (seat && this.mood === 'tea' && this.gives === 'cup') { const d = Math.min(far(him, seat.at), seat.by ? far(him, seat.by) : Infinity); if (d < REACH) add('sit', '', d - 0.2, () => this.sits()); }
    for (const x of this.things) { const d = far(him, [x.at[0], x.at[2]]); if (d < REACH) add('take', x.name, d, () => this.take(x), x); }
    for (const t of m.taken) { const x = this.home.owned.find((y) => y.id === t.id); if (!x || (x.coins && this.o.purse.coins < x.worth)) continue; const d = far(him, [x.at[0], x.at[2]]); if (d < REACH) add('back', x.name, d - 0.15, () => this.give([t]), x); }
    const known = m.taken.filter((t) => t.missed), price = owed(m) * G.times;
    if (known.length) for (const f of this.awake) { const d = far(him, f.at); if (d > HAND || f.hidden) continue; if (price && this.o.purse.coins >= price) add('pay', `${price} coins`, d, () => this.pay()); else if (known.every((t) => { const x = this.home.owned.find((y) => y.id === t.id); return !x?.coins || this.o.purse.coins >= x.worth; })) add('give', known.length > 1 ? 'all of it' : this.home.owned.find((x) => x.id === known[0].id)?.name ?? '', d, () => this.give(known)); }
    return all.sort((a, b) => a.near - b.near)[0] ?? null;
  }
  private press(dt: number, him: Him, at: Flat): void {
    this.wait -= dt; const next = this.wait > 0 ? null : this.offers(at), was = this.offered, same = next && was && next.what === was.what && next.about === was.about;
    if (!next) { this.asking?.stop(); this.asking = null; this.offered = null; this.about = ''; return; }
    if (!same) { this.asking?.stop(); this.asking = new Asking(PRESS[next.what]).start(); } this.offered = next; this.about = next.about;
    if (this.asking!.tick(him.hands) === 'done') { this.wait = 0.35; this.asking = null; this.offered = null; next.act(); }
  }
  private knock(): void {
    this.knocks = 0; const up = this.awake, m = this.memory; for (const f of this.folk) if (f.here && f.asleep) { this.woken(f); }
    if (up.length && !owed(m) && !wary(m, this.now)) this.say('knock');
  }
  private woken(f: Folk): void { f.asleep = false; f.rise(); this.tell({ type: 'woke' }); }
  private sits(): void { const s = this.home.seat!; this.seat = { at: this.world(s.at), facing: (s.face + this.o.frame.turn) * Math.PI / 180, high: s.high }; this.gives = 'full'; this.poured = 0; this.say('tea', true); this.tell({ type: 'sat' }); }
  private drinks(): void { const m = this.memory; this.gives = null; m.cups++; this.tell({ type: 'drank', heals: G.heals }); this.say('drunk', true); }
  /** where he stands when he gets up */
  get rises(): Vec { const s = this.home.seat, a = s?.by ?? this.home.way.reduce((x, y) => (far(y, s!.at) < far(x, s!.at) ? y : x)); return this.world(a); }

  // ---- one tick
  private him: Flat | null = null;
  tick(dt: number, him: Him): void {
    const at = into(this.o.frame, him.pos), [x, z] = at, jump = !(Math.abs(this.now - this.last) < JUMP), high = Math.abs(him.pos.y - (this.o.frame.y ?? 0)) < 2.2, m = this.memory; this.last = this.now;
    // (he has been put somewhere else: what was being said is over)
    const put = !!this.him && far(this.him, at) > MOVED; if (put) this.hush(); this.him = at;
    const deep = this.inside ? -0.05 : DEEP, was = this.inside; this.inside = high && x > deep && z > deep && x < this.wide - deep && z < this.deep - deep;
    for (const t of m.taken) if (!t.missed && this.now - t.at > G.misses && !this.inside && this.folk.some((f, i) => this.where(i).inside && this.where(i).hour.at === this.id && !f.asleep)) t.missed = true;
    this.byClock(jump); this.t += dt; this.knocks += dt; this.quiet = him.speed <= M.walkSpeed * 1.05 ? this.quiet + dt : 0; this.still = him.speed < 0.3 ? this.still + dt : 0;
    if (this.inside && !was) this.enters(); else if (!this.inside && was) this.goes(put);
    if (this.inside) this.gone += dt;
    if (this.inside && him.struck && !this.struck && !this.fighting && this.awake.length) { this.struck = true; if (this.home.temper === 'fight') this.become('fight'); else { this.become('caught'); this.call(); this.hides(); } }
    if (!this.fright(dt, him, at)) { this.act(dt, him, at); this.press(dt, him, at); } this.talk(dt); this.watchers(dt, at);
    const near = far(at, this.mat) < 14 ? at : null; for (const f of this.folk) if (f.here) { if (f.watch && this.inside) f.watch = at; f.tick(dt, near); }
  }
  private enters(): void {
    const m = this.memory; m.met++; this.gone = 0; this.struck = false; this.noticed = false; this.noise = 0; this.gives = null; this.seat = null; const here = this.folk.filter((f) => f.here && !f.away); this.tell({ type: 'enters', empty: !here.length });
    if (this.mood === 'guards' || this.coming !== null) return; this.become(!here.length ? 'empty' : this.awake.length ? 'calm' : 'asleep');
  }
  private goes(put: boolean): void {
    this.friend = false;
    this.tell({ type: 'leaves' }); this.seat = null; this.gives = null; this.knocks = Infinity; this.wait = 2.5;
    if (!put && ['out', 'tea', 'hide', 'calm'].includes(this.mood) && this.noticed && !this.fighting) this.say('left');
    if (this.mood !== 'guards' && !this.fighting) { this.become('calm'); this.settle(); }
    // (whoever is off with something of theirs is not waited for at the door)
    if (this.o.watch && this.hot && (this.coming !== null || this.mood === 'guards')) this.free('after');
  }
  /** he has something of theirs, and they saw him take it */
  private get hot(): boolean { return this.memory.taken.some((t) => t.seen); }
  /** would they say that he is not here? Whoever has sat with them, or been told a secret. null: nobody is here to say anything */
  get likes(): boolean | null { const m = this.memory; if (!this.folk.some((f) => f.here && !f.away && !f.asleep)) return null; return (m.cups > 0 || this.friend) && !wary(m, this.now) && !owed(m); }
  private friend = false;
  /** the guards had him by the collar: what he took from here is back */
  returned(): void { const m = this.memory; if (!m.taken.length) return; this.restore([...m.taken]); if (m.thefts) m.settled = this.now; }
  /** the guards are the street's again */
  private free(how: 'behind' | 'after' | 'off'): void {
    const here = this.guards.map((g) => ({ pos: { ...g.pos }, facing: g.facing })), him = this.him, dx = him ? him[0] - this.mat[0] : 0, dz = him ? him[1] - this.mat[1] : 0, d = Math.hypot(dx, dz), a = this.world([this.mat[0], this.mat[1]]), b = d > 0.5 ? this.world([this.mat[0] + dx / d, this.mat[1] + dz / d]) : null;
    this.guards.length = 0; this.coming = null; this.o.watch!.free(how, here, a, b && { x: b.x - a.x, y: 0, z: b.z - a.z }, this.id); this.become('calm'); this.tell({ type: 'guards', how: 'gone', ran: false }); this.comeHome(); this.settle();
  }
  // ---- a fight in the room
  private scared: Mood | null = null; private quietFor = 0; private backs = 0;
  /** Somebody fights in here, whoever began it, or he lies there: nobody says another word. Who has a place to hide is in it, and the others
   *  back away from him as far as the room goes. Two seconds after it they take up where they were */
  private fright(dt: number, him: Him, at: Flat): boolean {
    if (this.home.temper === 'fight' || this.fighting || this.mood === 'guards') return false;
    if (him.fights && this.inside) {
      this.quietFor = 0; this.still = 0;
      if (this.scared === null) { this.scared = this.mood; this.hush(); this.asking?.stop(); this.asking = this.offered = null; this.about = ''; this.seat = null; this.gives = null; for (const f of this.folk) if (f.here && f.asleep) this.woken(f); this.hides(); this.backs = 0; }
      if ((this.backs -= dt) <= 0) { this.backs = 0.8; this.backAway(at); }
    } else if (this.scared !== null && (!this.inside || (this.quietFor += dt) > 2)) {
      const was = this.scared; this.scared = null; if (was === 'hide' && this.inside) { this.become('hide'); this.hides(); } else { this.become(was === 'asleep' || !this.inside ? 'calm' : was); this.settle(); }
    }
    return this.scared !== null;
  }
  private backAway(at: Flat): void {
    const { way } = this.home, held: Flat[] = [];
    const spots = way.flatMap((p, i): Flat[] => (i ? [0.25, 0.5, 0.75, 1].map((k): Flat => [way[i - 1][0] + (p[0] - way[i - 1][0]) * k, way[i - 1][1] + (p[1] - way[i - 1][1]) * k]) : [p])).filter((p) => p[0] > 0.3 && p[1] > 0.3 && p[0] < this.wide - 0.3 && p[1] < this.deep - 0.3);
    this.folk.forEach((f, i) => {
      if (!f.here || f.away || f.hidden || f.leaving || (this.home.people[i].hide && f.walks)) return; f.watch = at;
      const best = spots.filter((p) => held.every((q) => far(p, q) > 0.6) && !f.stuck(p, at)).sort((a, b) => far(b, at) - far(a, at))[0];
      if (!best || far(best, at) < far(f.at, at) + 0.3) { if (!f.walks) f.rise('duck'); held.push(f.at); return; }
      held.push(best); f.go({ at: best, face: 0 }, 1.8, () => { f.watch = this.him; });
    });
  }
  private act(dt: number, him: Him, at: Flat): void {
    const { mood } = this; if (!this.inside || this.fighting) return;
    if (mood === 'calm' && !this.noticed && this.t > G.speaks - 0.02) this.answer({});
    else if (mood === 'asleep') {
      this.noise += (him.speed > M.walkSpeed * 1.05 ? G.running * Math.min(1.4, him.speed / M.runSpeed) : G.walking * Math.min(1, him.speed / M.walkSpeed)) * dt + (him.struck ? 1 : 0);
      if (this.noise >= G.wakes) { const f = this.folk.filter((q) => q.here && q.asleep).sort((a, b) => far(a.at, at) - far(b.at, at))[0]; if (f) this.woken(f); if (this.memory.taken.some((t) => t.at >= this.now - this.gone)) { this.saw(); return; } this.answer({ asleep: true }); }
    } else if (mood === 'out' || mood === 'hide') {
      if (!this.warned && this.t > G.warns) { this.warned = true; if (mood === 'out' || this.folk.some((f) => f.hidden)) this.say('warn'); if (mood === 'out') for (const f of this.awake) { f.rise('point'); f.watch = at; } }
      if (this.t > G.unwanted) { this.call(); this.mood = 'caught'; return; }
      // (whoever never got past him to hide speaks up as well, once he has stood still)
      if (mood === 'hide') { const h = this.folk.find((f) => f.hidden) ?? (this.t > G.calm ? this.folk.find((f) => f.here && f.walks && !f.away) : undefined); if (h && (far(h.at, at) < G.found || (this.still > G.calm && this.t > G.calm))) this.finds(h); }
    } else if (mood === 'tea') {
      if (this.seat) { this.poured += dt; if (him.moves && this.poured > 0.6) { this.seat = null; if (this.gives === null) { this.become('calm'); this.settle(); } else this.gives = 'cup'; } }
    } else if (mood === 'fight' && this.t > G.rises) this.stands();
  }
  private finds(h: Folk): void {
    const cold = wary(this.memory, this.now) || owed(this.memory) > 0; this.say(cold ? 'wary' : 'found', true); h.halt(); h.rise(); h.watch = this.him; this.become(cold ? 'out' : 'calm');
    if (!cold) { this.friend = true; this.say('secret'); this.tell({ type: 'secret' }); this.settle(); for (const f of this.awake) f.watch = this.him; }
  }
  private stands(): void {
    const up = this.folk.filter((f) => f.here), foes = up.map((f) => { f.rise(); f.tick(0, null); const i = this.folk.indexOf(f); return { kind: this.home.foes![i], at: { ...f.pos, y: this.o.frame.y ?? 0 }, facing: f.facing, who: { id: f.owner.id } }; });
    if (!foes.length) { this.become('empty'); return; }
    this.say('rise', true); this.fighting = true; for (const f of up) { f.here = false; f.away = true; } this.tell({ type: 'fight', foes });
  }
  /** they are beaten: what they leave is his */
  won(): void { if (!this.fighting) return; this.fighting = false; const m = this.memory; m.beaten = this.now; m.taken = []; this.become('empty'); this.noticed = true; this.say('beaten', true); }
  /** he is: they sit down again */
  lost(): void { if (!this.fighting) return; this.fighting = false; this.last = NaN; this.become('calm'); this.seat = null; this.hush(); }

  // ---- the guards
  private out = false;
  private watchers(dt: number, at: Flat): void {
    if (this.coming !== null) {
      this.coming -= dt; const own = this.o.watch, there = own ? own.take(this.world(this.mat)) : null; if (own) this.coming = there ? 0 : Math.max(0.5, this.coming);
      for (const h of there ?? []) { const g = new Folk({ id: `guard ${h.seed}`, name: 'Guard', voice: h.seed % 2 ? 'porter' : 'shop', seed: h.seed, pace: 2.1 }, this.o.frame, [this.lane[0], this.mat]); g.wears = UNIFORM; g.put({ at: into(this.o.frame, h.pos), face: h.facing / Math.PI * 180 - this.o.frame.turn }); this.guards.push(g); }
      if (!own && this.coming < 3.4 && (!this.guards.length || this.guards.every((g) => g.leaving))) { this.guards.length = 0; for (let i = 0; i < 2; i++) {
        const g = new Folk({ id: `guard ${i}`, name: 'Guard', voice: i ? 'porter' : 'shop', seed: 461 + i, pace: 2.1 }, this.o.frame, [this.lane[0], this.mat]), l = this.lane[0], [dx, dz] = [this.mat[0] - l[0], this.mat[1] - l[1]], d = Math.hypot(dx, dz);
        g.wears = UNIFORM; g.at = [l[0] - dx / d * i * 0.9, l[1] - dz / d * i * 0.9]; g.go({ at: [this.mat[0] - dx / d * (i * 0.9), this.mat[1] - dz / d * (i * 0.9)], face: 0 }); this.guards.push(g);
      } }
      if (this.coming <= 0) { this.coming = null; this.become('guards'); this.guardsOut = 0; this.beside = 0; const s = GUARDS[this.memory.met % GUARDS.length]; this.queue = []; this.speak({ who: s.who, text: s.text, voice: true }); this.tell({ type: 'guards', how: 'here', ran: false }); }
    }
    for (const g of this.guards) { g.watch = this.mood === 'guards' ? at : null; g.tick(dt, at); }
    if (this.guards.length && this.guards.every((g) => !g.here)) this.guards.length = 0;
    if (this.mood !== 'guards') return;
    if (this.inside) {
      this.guardsOut = 0; const g = this.guards[0]; if (g && !g.walks && far(g.at, at) > 1.1) g.go({ at: this.step, face: 0 });
      // (they are in the door and he is still here: they put him out, and what is not his stays)
      if ((this.beside += dt) > 4) { this.restore([...this.memory.taken]); if (this.memory.thefts) this.memory.settled = this.now; this.seat = null; this.tell({ type: 'thrownOut', to: this.world([this.mat[0] * 1.6 - this.step[0] * 0.6, this.mat[1] * 1.6 - this.step[1] * 0.6]) }); this.out = true; }
    } else if (this.o.watch) { const near = far(at, this.mat) < 12; this.free(this.hot && !this.out ? 'after' : near ? 'behind' : 'off'); this.out = false; }
    else if ((this.guardsOut += dt) > G.stay) {
      for (const g of this.guards) g.leave([this.lane[1]]); this.become('calm'); this.tell({ type: 'guards', how: 'gone', ran: false }); this.comeHome(); this.settle();
    }
  }
}
