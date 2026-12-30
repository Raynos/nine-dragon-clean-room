// The open zone: he is in a place, free, and everything there is to do in it is a part of its own, found by folder. A file in src/zone/open/ whose
// default export is a Part is one; adding it edits nothing else. A part that breaks is put out and named in the console, and the rest goes on.
//
//   import type { Part } from '../open';
//   export default { id: 'noodles', places: ['city'], begin(o) {
//     o.marks([{ id: 'noodles', kind: 'shop', at: STALL, name: 'Noodles' }]);
//     o.offers([{ id: 'eat', at: STALL, word: 'Eat', press: () => o.menu((shut) => page(shut)) }]);
//     return { tick(dt) {}, draw(dt) {}, end() {} };
//   } } satisfies Part;
import type { Game, Playing } from '../../pages/one/types';
import type { AudioEngine } from '../audio/engine';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Input } from '../core/input';
import { Breath } from '../duel/breathes';
import { Alone } from './stories/alone';
import type { Page } from '../menu/data';
import type { Mark, Mmo, Task } from '../mmo/state';
import type { Clock } from './clock';
import { comes } from './comes';
import type { Ground } from './grounds';
import type { Haul } from './haul';
import type { Visit } from './visit';

/** why nothing offers itself while somebody is after him */ export const CHASED = 'Not while they\'re after you'; /** s that it is said, once for each thing in a fight: on a phone it stood over him and whoever he fought, for as long as the fight went on there */ export const SAID = 2.5;
/** something he can press the use button for, when he is near it and nobody fights him */
export interface Offer { id: string; at: Vec; /** not the use button's: it only says that the hook is meant here, and `press` is never called */ by?: 'grapple'; /** m; 2 without it */ reach?: number; word: string; press(): void; /** s the button is to be held; without it one press does */ hold?: number; /** in a fight too */ always?: boolean; /** while somebody is after him its place says why he can do nothing there (CHASED, the same everywhere: this text is not asked any more). False: it says nothing */ shut?: string | false; /** it belongs to something he is in the middle of: it goes before every other, nearer or not */ first?: boolean; /** silent while he is in the middle of something so near to him (m; `middle`) */ waits?: number }
/** what the page gives; `Zone` adds what is a part's own */
export interface Base {
  /** the place he is in: a part that moves to another one asks for this and for nothing else */ readonly place: string;
  /** its scene, his body, marks, sounds, talks: game.scene, game.hero.pos, game.sound('coin'), game.talk('m3/knock'), game.extras */ readonly game: Game;
  /** he is in a district of the city, and this part runs for it beside the city's own ones: what belongs to the whole city is theirs. Its `place` may be called otherwise than the district */ readonly inside?: true;
  /** He is not in that district, only near something of it: what there is but one of (the name on the map) is not its to say. It may change while the part runs */ readonly beside?: boolean;
  /** he has walked in over its border, with his eyes open: nobody may step out of the air before him (grounds.ts). Not so on a journey, or when the page opens */ readonly foot?: boolean;
  readonly ground: Ground; readonly visit: Visit; readonly fight: Fight; readonly input: Input; readonly clock: Clock; readonly mmo: Mmo; readonly haul: Haul;
  /** for a part that makes a tone of its own; everything else is game.sound */ readonly audio?: AudioEngine;
  /** The voice of whoever says something in passing: how long it takes (s), 0 if there is none. Only while nobody else speaks. `busy`: a passer-by does, under a caption (Game.street). Left out: nobody is heard */ readonly voice?: { say(take: string): Promise<number>; hush(): void; readonly busy?: boolean };
  /** What a beat of a mission sounds like, its music and its bed (src/one/sound.ts), as long as it is played here; null: the city's own again */ readonly hears?: (beat: { mission: string; beat: string; /** for a beat without a sound of its own: the place it plays in, as the mission calls it */ place?: string } | null) => void;
  /** something worth keeping has happened: the save is written at the end of this tick */ soon(): void;
  /** a menu over the game, which stands still under it. Its page's `back` is `shut` */ menu(page: (shut: () => void) => Page): void;
  /** a window of the part's own: the game stands still while it is on, and the mouse is free */ window(on: boolean): void;
  /** the missions there are to begin, in order */ readonly missions: readonly string[];
  /** to another place of the city, by its name, and there to that spot (Free.spot) */ goes(place: string, spot?: string): void;
  /** Does that under the dark, as a way inside a big place: it gets dark, his hands and the fight rest, the work is done, and after one tick it is light again. Also when the work fails: then the promise does too */ covered?(work: () => Promise<void> | void, /** a journey: where to, by its spot, and what its sign says. Then the picture of that part stands there meanwhile and not the plain dark */ to?: { place: string; spot?: string; name: string }): Promise<void>;
}
export interface Zone extends Base {
  /** all pins of this part, each time they change (the round map, the big one, over heads) */ marks(all: readonly Mark[]): void;
  /** all its lines in the tracker */ tasks(all: readonly Task[]): void;
  /** all he can press here */ offers(all: readonly Offer[]): void;
  /** This is played now, as a beat of a mission is: a talk, a small game, a film. It has his hands and the lens as it says, until its tick says 'done' or
   *  'lost'; then `then`. False: something else has them. `offers`: what this part itself offers with `always` can be pressed all the while, and nothing else */ plays(p: Playing, then?: (how: 'done' | 'lost') => void, offers?: 'offers'): boolean;
  /** here is what he has to do next in something he has begun (a step of a side story). Null: nothing */ middle(at: Vec | null): void;
  /** nobody fights him and nothing is played */ readonly calm: boolean;
  /** The part with his hands now. A conversation can outlast a purchase. */
  readonly playedBy?: string;
  /** a scene has his hands and the lens: nothing that only shows him the way stands in the picture */ readonly film?: boolean;
  /** a beat, a talk or a small game is played now: it says itself where he has to go, be it over a roof's edge */ readonly played?: boolean; /** the key that its hint on the screen names now */ readonly asks?: string | null;
  /** he is in the middle of a side story: something is to be done next */ readonly busy: boolean;
  /** m to the nearest of what he has to do next in a side story; Infinity: he is in none */ readonly step: number;
  near(at: Vec, r: number): boolean;
  /** places by the names the quests' goals use ({ do: 'go', at: 'red-door-steps' }): he is there when he is near */ knows(places: Readonly<Record<string, Vec>>): void;
}
export interface Running { /** once a tick of the game, not under a menu */ tick?(dt: number): void; /** once a picture while the place is still covered and nothing ticks: puts there what has to stand in the first picture he sees */ early?(): void; /** once a picture */ draw?(dt: number): void; /** his own lens a little otherwise, while nothing is played (Playing.shot) */ readonly shot?: Playing['shot']; /** he leaves the place: what it put into the scene goes */ end?(): void }
export interface Part { id: string; /** left out: everywhere */ places?: readonly string[]; /** It also runs for a district he is not in, once something of that one is near him (city/beside.ts): for what lies at a place and is his who stands there. Such a part keeps nothing that there is but one of, or asks `Zone.beside`. `whole`: only while he is in another part of the same district (Card.partOf): it is one place to him, and a stair of it may have a card of its own */ beside?: true | 'whole'; begin(o: Zone): Running | void | Promise<Running | void> }

/** who has gone so far (m) without a leap of so far (m) in one tick has come on foot. (By the time alone it was also he who stood still after a journey, until the district's files were there) */
const FOOT = { walks: 3, step: 2 } as const;
const files = import.meta.glob<{ default: Part | undefined }>('./open/*.ts');
export const partsOf = async (): Promise<Part[]> => (await Promise.all(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).map(async ([path, get]) => {
  try { const { default: p } = await comes(get); if (p?.begin) return p; throw new Error('no part is its default export'); } catch (e) { console.warn(`the city goes on without ${path}:`, e); return null; }
}))).filter((p) => p !== null);

/** Lost in a beat of a mission never, once, twice, more often: so much of their worth the blows in it have. Half the missions had no such help at all */
export const KINDER = [1, .85, .7, .6] as const;
interface One { part: Part; run: Running; marks: readonly Mark[]; tasks: readonly Task[]; offers: readonly Offer[]; middle: Vec | null; out: boolean; /** the district it runs for; null: the place itself */ of: Ground | null }

/** The game as a district sees it: its own marks by their own names ('smith' for 'west-market/smith'). All else is the game itself */
const within = (game: Game, id: string): Game => { const marks = { ...game.marks, ...Object.fromEntries(Object.entries(game.marks).filter(([n]) => n.startsWith(`${id}/`)).map(([n, m]) => [n.slice(id.length + 1), m])) }; return new Proxy(game, { get: (g, k) => { if (k === 'marks') return marks; const x: unknown = Reflect.get(g, k, g); return typeof x === 'function' ? x.bind(g) as unknown : x; }, set: (g, k, x) => Reflect.set(g, k, x, g) }); };

export class Open {
  private readonly all: One[] = []; private now: { p: Playing; then?: (how: 'done' | 'lost') => void; /** whose offers can be pressed in it */ of: One | null; /** who asked for it */ by: One } | null = null; private changed = true; private readonly known = new Map<string, Vec>(); private held = 0; private holds: Offer | null = null;
  /** whoever comes into a mission's next fight with little health takes a breath first */ private readonly breath: Breath; private readonly alone: Alone;
  private constructor(private readonly base: Base) { this.breath = new Breath(base.fight, base.game); this.alone = new Alone(base.fight); }
  static async begin(base: Base, parts?: readonly Part[]): Promise<Open> { /* (the city's cards as his save has them, before any part reads one) */ const { quests } = base.visit ?? {}, { CARDS, settle } = await import('./city/district'); if (quests) settle((id) => quests.done(id)); const open = new Open(base); open.whole = (id) => CARDS.find((c) => c.id === id)?.partOf ?? id; open.parts = parts ?? await partsOf(); await open.adds(base, null); return open; }
  private parts: readonly Part[] = []; /** ms until each part had begun: the cover waits for all of them */ readonly took: Record<string, number> = {};
  private async adds(base: Base, of: Ground | null): Promise<void> {
    for (const part of this.parts.filter((p) => !p.places || p.places.includes(base.place))) {
      if (this.over) return; if (!this.runs(part, of) || (of && this.all.some((x) => x.part === part && x.of?.id === of.id))) continue;
      const one: One = { part, run: {}, marks: [], tasks: [], offers: [], middle: null, out: false, of }; this.all.push(one);
      const t = performance.now(); try { const run = await part.begin(this.zone(one, base)) ?? {}; if (one.out) run.end?.(); else one.run = run; } catch (e) { this.puts(one, e); } this.took[part.id] = Math.round(performance.now() - t);
    }
  }
  private inner: Ground | null = null; private want: Ground | null = null; /** those he is only near */ private next: readonly Ground[] = []; private near: readonly Ground[] = []; private ran = '';
  private runs(part: Part, of: Ground | null): boolean { return !of || of.id === this.inner?.id || (!!part.beside && this.next.some((g) => g.id === of.id) && (part.beside === true || (!!this.inner && this.whole(of.id) === this.whole(this.inner.id)))); }
  /** the district that one is a part of (Card.partOf) */ private whole = (id: string): string => id;
  /** He has crossed into a district of the city, which has a ground of its own (its camps, contracts, finds and spots); null: he is in none. The parts begin
   *  for it with `place` = its id, beside those of the city, and end when he leaves. The same one again does nothing. While somebody fights him, or
   *  something is played, it waits: whoever he fights does not vanish at a border.
   *  `near`: districts that have something near him, whichever he is in. Of these only the parts run that say so (`Part.beside`), and they go on when he crosses over */
  enters(ground: Ground | null, near: readonly Ground[] = []): void { this.want = ground; this.near = near; }
  /** so far he has gone on his own feet (m): from one tick to the next he was never set down elsewhere */
  private goes = 0; private was: Vec | null = null;
  private feet(): void { const { x, y, z } = this.base.game.hero.pos, by = this.was ? this.far(this.was) : Infinity; this.goes = by < FOOT.step ? this.goes + by : 0; this.was = { x, y, z }; }
  private crosses(): void {
    const { base, all, want } = this, next = this.near.filter((g) => g.id !== want?.id), ran = [want, ...next].map((g) => g?.id ?? '').join(); if (ran === this.ran || !this.calm) return;
    this.ran = ran; this.inner = want; this.next = next; this.changed = true;
    for (const one of all.filter((x) => !this.runs(x.part, x.of))) { try { one.run.end?.(); } catch (e) { console.warn(`${one.part.id} does not end:`, e); } one.out = true; one.run = {}; all.splice(all.indexOf(one), 1); }
    for (const g of want ? [want, ...next] : next) void this.adds(Object.assign(Object.create(base) as Base, { inside: true, foot: this.goes > FOOT.walks, place: g.id, ground: g, game: within(base.game, g.id) }), g);
  }
  private zone(one: One, base: Base): Zone {
    const own = {
      marks: (all: readonly Mark[]) => { one.marks = all; this.changed = true; }, tasks: (all: readonly Task[]) => { one.tasks = all; this.changed = true; }, offers: (all: readonly Offer[]) => { one.offers = all; }, middle: (at: Vec | null) => { one.middle = at; },
      plays: (p: Playing, then?: (how: 'done' | 'lost') => void, offers?: 'offers') => { if (this.now || one.out) return false; if (offers) for (const k of ['use', 'prompt'] as const) Object.defineProperty(p, k, { ...Object.getOwnPropertyDescriptor(this.walk, k), configurable: true }); this.now = { p, then, of: offers ? one : null, by: one }; this.changed = true; return true; }, near: (at: Vec, r: number) => this.far(at) <= r,
      knows: (places: Readonly<Record<string, Vec>>) => { for (const [n, p] of Object.entries(places)) this.known.set(n, p); },
    };
    return Object.defineProperties(Object.assign(Object.create(base) as Base, own), { beside: { get: () => !!one.of && one.of.id !== this.inner?.id }, calm: { get: () => this.calm }, film: { get: () => this.now?.p.hands === 'none' && !!this.now.p.lens }, played: { get: () => !!this.now }, playedBy: { get: () => this.now?.by.part.id }, asks: { get: () => this.now?.p.prompt?.press ?? this.now?.p.offer?.press ?? null }, busy: { get: () => this.all.some((x) => x.middle) }, step: { get: () => Math.min(Infinity, ...this.all.flatMap((x) => (x.middle ? [this.far(x.middle)] : []))) } }) as Zone;
  }
  /** it broke: out with it, and nobody else notices */
  private puts(one: One, e: unknown): void { if (one.out) return; one.out = true; one.marks = []; one.tasks = []; one.offers = []; one.middle = null; this.changed = true; console.warn(`the city goes on without ${one.part.id}:`, e); try { one.run.end?.(); } catch { /* (it is out already) */ } }
  private each(what: (r: Running) => void): void { for (const one of this.all) if (!one.out) try { what(one.run); } catch (e) { this.puts(one, e); } }
  private far(at: Vec): number { const h = this.base.game.hero.pos; return Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z); }
  get calm(): boolean { return !this.now && !this.base.fight.fighting; }
  private offer(): Offer | null {
    let best: Offer | null = null, d = Infinity; const { now } = this; if ((now && !now.of) || /* (he lies there beaten) */ this.base.fight.fighter.down) return null; const fights = !!now || this.base.fight.fighting; if (!fights) this.told.clear(); const middle = Math.min(Infinity, ...this.all.flatMap((x) => (x.middle ? [this.far(x.middle)] : [])));
    for (const one of now?.of ? [now.of] : this.all) for (const o of one.offers) { const f = this.far(o.at), before = !best?.first === !o.first ? f < d : !!o.first; if (f <= (o.reach ?? 2) && before && (!fights || o.always) && middle > (o.waits ?? -1)) { d = f; best = o; } }
    return best;
  }
  /** since when (s of the fight) each thing has said so */ private readonly told = new Map<string, number>();
  /** what he stands at says why it does nothing now: a find, a board, a shop, a view, a door */
  private shut(): { at: Vec; word: string; press(): void; mute: true } | null {
    if (this.now || !this.base.fight.fighting) return null; const middle = Math.min(Infinity, ...this.all.flatMap((x) => (x.middle ? [this.far(x.middle)] : [])));
    const o = this.all.flatMap((x) => x.offers).filter((x) => x.shut !== false && !x.by && !x.always && middle > (x.waits ?? -1) && this.far(x.at) <= (x.reach ?? 2)).sort((a, b) => this.far(a.at) - this.far(b.at))[0], { time } = this.base.fight; if (o && !this.told.has(o.id)) this.told.set(o.id, time); return o && time - this.told.get(o.id)! < SAID ? { at: o.at, word: CHASED, press() {}, mute: true } : null;
  }
  private press(o: Offer): void { try { o.press(); } catch (e) { const one = this.all.find((x) => x.offers.includes(o)); if (one) this.puts(one, e); } }
  private readonly walk: Playing = ((open: Open): Playing => ({
    roams: true,
    hands: 'all', tick: () => 'on', stop() {}, get shot() { for (const { run } of open.all) if (run.shot) return run.shot; return undefined; }, use: () => { const o = open.offer(); return o ? (o.hold || o.by ? null : { at: o.at, word: o.word, press: () => open.press(o) }) : open.shut(); },
    get prompt() { const o = open.offer(); return o?.by ? { press: o.by, text: o.word } : o?.hold ? { press: 'interact' as const, text: o.word, hold: o.hold, far: Math.min(1, open.held / o.hold) } : null; },
  }))(this);
  /** what is to be held, and is */
  private hand(dt: number): void {
    const o = this.offer(), on = o?.hold && this.base.game.hand.isHeld('interact'); if (o !== this.holds) { this.holds = o; this.held = 0; } if (!on) { this.held = 0; return; }
    const was = this.held; this.held += dt; if (was < o.hold! && this.held >= o.hold!) this.press(o);
  }
  /** what the page plays now: he walks, or what a part has asked for */
  get playing(): Playing { return this.now?.p ?? this.walk; }
  skip(): void { this.now?.p.skip?.(); }
  /** so often something broke that was played here (a file of it did not come) */ broke = 0;
  tick(dt: number): void {
    const { base: { mmo, visit }, now } = this; this.feet(); this.crosses(); visit.city.tick(dt); this.hand(dt);
    visit.tick({ dt, level: visit.earner.person.level, calm: this.calm, near: (name, r = 2) => { const at = this.known.get(name); return !!at && this.far(at) <= Math.max(r, 1); }, beaten: (x) => visit.won.camps.includes(x), aboard: (x) => visit.rode.has(x) }); this.each((r) => r.tick?.(dt));
    this.eases(now?.p); this.breath.tick(now?.p); this.alone.tick(dt, now?.p); if (now) { let is: ReturnType<Playing['tick']>; try { is = now.p.tick(dt); } catch (e) { console.warn('what was played here broke:', e); this.broke++; is = 'lost'; } if (is !== 'on') { if (is === 'lost') this.loses(now.p); this.now = null; this.changed = true; now.p.stop(); now.then?.(is); } }
    if (!this.changed) return; this.changed = false; mmo.marks = [...this.all.flatMap((o) => (/* (two counters of one name, here and next door, are two signs) */ o.of && o.of.id !== this.inner?.id ? o.marks.map((m) => ({ ...m, id: `${o.of!.id}/${m.id}` })) : o.marks)), ...mmo.marks.filter((m) => m.kind === 'loot')]; /* (while something is played: nobody is sent to look for work in the middle of it) */ const on = this.now; mmo.tasks = this.all.flatMap((o) => (on && !on.of && on.by !== o ? [] : o.tasks));
  }
  draw(dt: number): void { this.each((r) => r.draw?.(dt)); }
  /** once a picture while the place is still covered (Running.early) */ early(): void { this.each((r) => r.early?.()); }
  /** he is beaten: what was played is over */
  /** where he gets up, if what he lost says so (Playing.rises) */ rises: NonNullable<Playing['rises']> | null = null;
  /** the beat he has lost last, and how often one after the other */ private lost: { beat: string; times: number } | null = null;
  private loses(p: Playing): void { const { beat } = p; if (beat && this.base.fight.fighter.down) this.lost = { beat, times: this.lost?.beat === beat ? this.lost.times + 1 : 1 }; }
  /** (the heads of the city count for themselves, and so do a few of the missions' own: with those it comes on top) */ private eases(p: Playing | undefined): void { const { lost, base: { fight } } = this, beat = p?.beat; if (lost && beat && beat !== lost.beat) this.lost = null; fight.kinder = beat && beat === lost?.beat ? KINDER[Math.min(lost.times, KINDER.length - 1)]! : 1; }
  falls(): void { const { now } = this; if (now) this.loses(now.p); this.rises = now?.p.rises ?? null; if (!now) return; this.now = null; this.changed = true; now.p.stop(); now.then?.('lost'); }
  private over = false;
  /** He leaves the place. A part of a district that is only just starting ends as soon as it has begun, and the ones after it don't begin at all: else they would
   *  stay for good, and with them the whole city he has left (155 MB of heap and over 340 of buffers a visit, 22 December 2026) */
  end(): void { this.falls(); this.each((r) => r.end?.()); this.over = true; for (const one of this.all) one.out = true; }
}
