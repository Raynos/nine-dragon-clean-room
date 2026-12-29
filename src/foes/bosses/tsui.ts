// Tsui, who has planned every fight of the Goodnight show for twenty years (story-v2/bosses-and-zone.md): the rules of her fight, with no renderer. Level 19. To plan a man's
// fights she has to know what he will do before he does it. What is learnt here: he has habits, and other people can see them.
//   Round one    the cards. She has the answer to the three things this player does most, and to those alone. They hang on her wall. Anything else goes through.
//   Round two    off the book. She breaks her pencil and watches. A blow that has landed won't land the next two times. She throws furniture: she bends her knees for the oak, and
//                what is balsa breaks on him like biscuit, while she looks where it went.
//   Round three  Ren Tao. A straw hat: she does his last five moves back to him, in their order. The last blow has to be one that he hasn't landed in this fight.
import type { Weak } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import { called } from '../../combat/habits';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { M } from '../../metrics';
import { type Habits, most } from '../../zone/habits';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick;
/** what somebody is taken to do most, who has no numbers yet */
const GUESS = ['cut', 'parry', 'dodge-back'] as const;
export const TSUI = {
  /** what gets through: something she has a card for, something she hasn't; what she has just seen; while she plays him; and while she stands open */
  carded: 0.06, free: 0.75, seen: 0.08, played: 0.4, tells: 1.35,
  /** a blow that has landed won't land the next so many times */ twice: 2,
  /** s between two of her rows; m/s; m she keeps, in each round */ rests: [0.85, 0.7, 0.35], pace: [2.4, 2.8, 3.2], keeps: 2.3,
  /** s she stands open: after a row, after a blow of hers that he turned aside and that she has no card for, after balsa broke on him, after his five */
  after: 1.5, turned: 1.2, balsa: 1.9, five: 2.6,
  /** so many blows are a row of hers; so many rows between two throws */ row: 2, throws: 1,
  /** s she is down at the rack for what she takes */ down: 0.6,
  /** a throw: s in the air, m about the place where it still finds him, m from a rack at which she can take something */ flies: 0.5, finds: 1, takes: 1.5,
  /** how many of his moves she plays */ plays: 5,
  /** s that she holds out for something new once she has nothing left; then anything will do */ waits: 16,
  eases: [1, 0.7, 0.45],
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, does: 'parry', strike: 'arc', from: [0, 3.4], wind: 0.95, recover: 0.4, cd: 0.1, mul: 0.8, reach: 2.7, arc: 120, lunge: 0.8, lock: 0.2, knock: 2, ...o });
const thrown = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'ring', does: 'dodge', from: [0, 40], wind: 1.35, recover: 0.4, cd: 0.1, mul: 1.1, reach: 40, arc: 360, lock: 0, knock: 5, ...o });
export const TSUI_BLOWS = {
  // her own, from the book
  down: blow('down', 'As it is on the plan', { wind: 1 }), across: blow('across', 'And across', { wind: 0.8, arc: 160, mul: 0.75 }),
  /** for whoever turns everything aside: this one never comes */ sham: blow('sham', 'And across', { wind: 0.8, recover: 0.05, mul: 0, feint: true, then: 'late' }), late: blow('late', 'And now it comes', { wind: 0.62, chained: true, mul: 0.85 }),
  /** her answer to a cut she knows; and to a dash: she is there already */ rap: blow('rap', 'She had that written down', { wind: 0.62, recover: 0.3, mul: 0.55, reach: 2.4 }), there: blow('there', 'Your mark is over there', { wind: 0.7, recover: 0.35, mul: 0.7, lunge: 2.6, stops: true, reach: 2.9, from: [0, 7] }),
  // furniture. (Both are called the same and warned of the same: her knees tell them apart, and nothing on the screen does)
  oak: thrown('oak', 'A chair', { knock: 7 }), balsa: thrown('balsa', 'A chair', { mul: 0.08, knock: 0.5 }),
  // his own, given back
  'as cut': blow('as cut', 'Your cut', { wind: 0.72, recover: 0.12, mul: 0.55 }), 'as back': blow('as back', 'Your cut, back again', { wind: 0.62, recover: 0.12, mul: 0.55 }), 'as thrust': blow('as thrust', 'Your thrust', { wind: 0.8, recover: 0.2, mul: 0.8, arc: 60, reach: 3.1, lunge: 1.2, stops: true }),
  'as heavy': blow('as heavy', 'Your heavy blow', { does: 'dodge', wind: 1.05, recover: 0.3, mul: 1.25, arc: 170, heavy: true, knock: 6 }), 'as counter': blow('as counter', 'Your counter', { wind: 0.6, recover: 0.2, mul: 0.85, lunge: 1.5, stops: true, from: [0, 5] }),
} as const satisfies Readonly<Record<string, Attack>>;
type BlowId = keyof typeof TSUI_BLOWS;
/** what she does for each of his: a blow, or a step that way */
const ECHO: Readonly<Record<string, BlowId>> = { cut: 'as cut', thrust: 'as thrust', heavy: 'as heavy', counter: 'as counter', drop: 'as heavy', shot: 'as thrust', hook: 'as thrust', 'dodge-forward': 'as thrust' };
const echo = (h: string, n: number): BlowId | 'steps' => (h === 'cut' && n % 2 ? 'as back' : ECHO[h] ?? (h.startsWith('skill-') || h.startsWith('lesson-') ? 'as heavy' : 'steps'));

/** a chair or a bottle: in her hands, on its way, or gone where it fell */
export interface Prop { real: boolean; how: 'hand' | 'flies'; from: Vec; to: Vec; t: number; of: number }
export const propAt = ({ from, to, t, of }: Prop): Vec => { const u = Math.min(1, t / of); return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u + 2.8 * u * (1 - u), z: from.z + (to.z - from.z) * u }; };
export type TsuiEvent = { type: 'round'; round: 2 | 3 } | /** she knew it: from a card, or for having just seen it, or it isn't new */ { type: 'knew'; habit: string; from: 'card' | 'eyes' | 'last' } | { type: 'takes'; real: boolean } | { type: 'throws' } | /** on him or on the boards */ { type: 'breaks'; at: Vec; real: boolean; on: boolean }
  | /** she begins his five */ { type: 'plays'; all: readonly string[] } | { type: 'beaten'; by: string };
export interface TsuiSetup { /** where furniture stands against the wall */ racks: readonly Vec[]; /** the counter of this fight: what he does as he does it, and in what order */ habits: Pick<Habits, 'on' | 'row' | 'blow'>; /** his numbers from all he has fought so far. Only read */ did?: Readonly<Record<string, number>>; tries?: number; /** with these she does without a card, or without the oak (a camp of hers is beaten) */ less?: readonly ('card' | 'oak')[]; on?: (e: TsuiEvent) => void }

/** the three on her wall */
export function cardsOf(did: Readonly<Record<string, number>>): string[] { const own = most({ did: { ...did } }).map(([h]) => h); return [...own, ...GUESS.filter((h) => !own.includes(h))].slice(0, 3); }
export class Tsui implements Mind {
  readonly look: Shown = { stance: 'plan', k: 0 }; readonly dogged = true; readonly looms = 8; readonly swivel = 9;
  round: 1 | 2 | 3 = 1; /** s she is open */ open = 0; /** what hangs on her wall */ readonly cards: readonly string[];
  /** what has landed on her in this fight; and what won't the next so many times */ readonly landed = new Set<string>(); readonly debt = new Map<string, number>();
  /** what she plays now, and how far she is */ plays: readonly string[] = []; at = 0; prop: Prop | null = null;
  private wait = 0.9; private n = 0; private rows = 0; private quick: BlowId | null = null; private saw: Act | null = null; private step: { x: number; z: number; t: number } | null = null; private begun = false; private last_ = 0; private lifts: { rack: Vec; real: boolean; t: number } | null = null; private hatT = 0; private thrownN = 0;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: TsuiSetup) {
    this.cards = cardsOf(o.did ?? {}).slice(0, o.less?.includes('card') ? 2 : 3); this.deaf = o.habits.on((h) => { if (this.over || !f.awake || this.round !== 1 || this.open > 0) return; if (h.startsWith('dodge-') && this.cards.includes(h)) { this.knows(h, 'card'); this.quick = 'there'; } });
  }
  /** she hears no more of him */ private readonly deaf: () => void; end(): void { this.deaf(); }
  private get over(): boolean { return !this.f.alive || this.f.yielded; }
  private get hero(): Vec { return this.f.fight.hero.pos; }
  private get far(): number { return Math.hypot(this.hero.x - this.f.pos.x, this.hero.z - this.f.pos.z); }
  private get floor(): number { return this.round === 3 ? 0 : Math.ceil(this.f.maxHp * (1 - this.round / 3)); }
  /** how far she is turned away from him (rad) */ private get turned(): number { return Math.abs(angDiff(this.f.facing, Math.atan2(this.hero.x - this.f.pos.x, this.hero.z - this.f.pos.z))); }
  private tell(e: TsuiEvent): void { this.o.on?.(e); }
  private knows(habit: string, from: 'card' | 'eyes' | 'last'): void { this.tell({ type: 'knew', habit, from }); }
  private begins(): void { const k = TSUI.eases[Math.min(this.o.tries ?? 0, TSUI.eases.length - 1)]!; this.f.change(Object.values(TSUI_BLOWS).map((a) => ({ ...a, mul: a.mul * k })), TSUI.pace[this.round - 1]!, this.floor); }
  private opens(secs: number): void { this.open = Math.max(this.open, secs); this.quick = null; this.n = 0; this.b.drop(); this.prop = null; this.lifts = null; }
  /** she counts on it that he turns everything aside */ private get sure(): boolean { return this.cards.includes('parry') || this.cards.includes('hold'); }
  /** something of the furniture is in both her hands */ get carries(): boolean { return this.prop ? this.prop.how === 'hand' : !!this.lifts && this.lifts.t > 0; }
  /** only something new ends it now, and there is nothing else left of her */
  get asksNew(): boolean { return this.round === 3 && this.f.hp <= 1.5 && !this.over; }

  tick(): void {
    const { f } = this, { act } = f; if (!this.begun) { this.begun = true; this.begins(); }
    if (!act) this.wait = Math.max(0, this.wait - DT); if (this.open > 0 && (this.open = Math.max(0, this.open - DT)) <= 0) this.wait = 0.45; if (this.hatT > 0) this.hatT -= DT; this.last_ = this.asksNew ? this.last_ + DT : 0;
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; this.done(was); } if (act) this.saw = act;
    if (this.prop) { const { pos, facing } = f; if (this.prop.how === 'hand') this.prop.from = { x: pos.x + Math.sin(facing) * 0.35, y: pos.y + 1.55, z: pos.z + Math.cos(facing) * 0.35 }; else this.prop.t += DT; }
    this.look.stance = this.open > 0 ? 'open' : this.hatT > 0 ? 'hat' : act ? (act.a.strike === 'ring' ? 'throws' : 'strikes') : this.lifts && this.lifts.t > 0 ? (this.lifts.real ? 'lifts' : 'takes') : this.round === 3 ? 'as him' : 'plan'; this.look.spent = this.open > 0; this.look.k = this.round - 1;
  }
  /** that blow is over */
  private done({ a, tell }: Act): void {
    if (this.open > 0 || !tell.struck || a.feint) return; if (a.strike === 'ring') { this.wait = 0.5; return; }
    if (a.id === 'rap' || a.id === 'there') { this.wait = 0.45; return; }
    if (this.round === 3) { this.next(); return; }
    this.n++; if (this.n >= TSUI.row) { this.rows++; this.opens(TSUI.after); } else this.wait = 0.2;
  }
  /** on to the next of his moves */
  private next(): void { this.at++; this.wait = TSUI.rests[2]; if (this.at >= this.plays.length) { this.plays = []; this.opens(TSUI.five); } }

  fight(): boolean {
    const { f, b } = this, h = this.hero, d = this.far, near = f.fight.heroGround;
    if (this.step) { this.step.t -= DT; b.step(this.step.x, this.step.z, 5); b.face(h, 12); if (this.step.t <= 0) { this.step = null; this.next(); } return true; }
    if (this.lifts) { this.fetches(); return true; }
    b.face(h, this.open > 0 ? 1.5 : 8); if (this.open > 0 || this.hatT > 0) return true;
    if (this.quick) { const id = this.quick; if (d < (id === 'there' ? 6 : 3.2)) this.asks(id); else b.go(near, 4.5); return true; }
    if (this.round === 2 && this.rows >= TSUI.throws && this.wait <= 0 && this.o.racks.length) { this.rows = 0; const rack = [...this.o.racks].sort((p, q) => Math.hypot(p.x - f.pos.x, p.z - f.pos.z) - Math.hypot(q.x - f.pos.x, q.z - f.pos.z))[0]!; this.lifts = { rack, real: !this.o.less?.includes('oak') && this.thrownN++ % 2 === 0, t: 0 }; return true; }
    if (this.round === 3) { this.echoes(d); return true; }
    if (d > TSUI.keeps + 0.7) { b.go(near, TSUI.pace[this.round - 1]!); return true; } if (this.wait > 0) { if (d < 1.4) this.steps(-1); return true; }
    this.asks(this.n % TSUI.row === 0 ? 'down' : this.sure && this.round === 1 ? 'sham' : 'across'); return true;
  }
  /** to the rack, down for it, and round to him. How deep she bends says what it weighs */
  private fetches(): void {
    const { f, b } = this, l = this.lifts!; if (l.t <= 0 && Math.hypot(f.pos.x - l.rack.x, f.pos.z - l.rack.z) > TSUI.takes && b.go(l.rack, 5)) return;
    if (l.t <= 0) { this.tell({ type: 'takes', real: l.real }); } l.t += DT; b.face(l.t < TSUI.down ? l.rack : this.hero, 10); /* (round to him first: nobody is thrown at by a back) */ if (l.t < TSUI.down + 0.25 || (this.turned > 0.35 && l.t < 2)) return;
    if (!this.prop) this.prop = { real: l.real, how: 'hand', from: { ...f.pos }, to: { ...f.pos }, t: 0, of: TSUI.flies }; if (f.act) return; this.asks(l.real ? 'oak' : 'balsa'); if (l.t > 3) { this.lifts = null; this.prop = null; }
  }
  private echoes(d: number): void {
    const { b } = this; if (!this.plays.length) { const own = this.o.habits.row.slice(-TSUI.plays); this.plays = own.length ? own : ['cut']; this.at = 0; this.wait = 0.5; this.tell({ type: 'plays', all: this.plays }); }
    const h = this.plays[this.at]!, does = echo(h, this.at), x = (this.hero.x - this.f.pos.x) / (d || 1), z = (this.hero.z - this.f.pos.z) / (d || 1); if (this.wait > 0) { if (d > TSUI.keeps + 1) b.go(this.f.fight.heroGround, TSUI.pace[2]); return; }
    if (does === 'steps') { const [a, c] = h === 'dodge-left' ? [z, -x] : h === 'dodge-right' ? [-z, x] : [-x, -z]; this.step = { x: a, z: c, t: h.startsWith('dodge-') ? 0.3 : 0.12 }; return; }
    if (d > TSUI_BLOWS[does].from[1] - 0.4) b.go(this.f.fight.heroGround, 4.2); else this.asks(does);
  }
  private asks(id: BlowId): void { this.b.rest(id, 0); if (this.b.ask(id, { blind: true, far: true }) && this.quick === id) this.quick = null; }
  private steps(k: number): void { const d = this.far || 1; this.b.step((this.hero.x - this.f.pos.x) / d * k, (this.hero.z - this.f.pos.z) / d * k, 1.6); }

  // ---- furniture
  aim(act: Act): boolean { return act.a.strike === 'ring'; }
  during(act: Act, left: number): void {
    const p = this.prop; if (act.a.strike !== 'ring' || !p || p.how !== 'hand' || left > TSUI.flies) return; const h = this.hero, v = this.f.fight.hero.vel; p.how = 'flies'; p.of = TSUI.flies; p.t = TSUI.flies - left; p.to = { x: h.x + v.x * 0.2, y: h.y + 0.7, z: h.z + v.z * 0.2 }; this.tell({ type: 'throws' });
  }
  strike(act: Act): boolean {
    if (act.a.strike !== 'ring') return false; act.over = true; const { f, prop: p } = this, { fight, fight: { hero, fighter } } = f; this.prop = null; this.lifts = null; if (!p) return true;
    const off = Math.hypot(hero.pos.x - p.to.x, hero.pos.z - p.to.z), on = off < TSUI.finds && !fighter.safe; this.tell({ type: 'breaks', at: { ...p.to }, real: p.real, on }); if (!on) { fight.emit({ type: 'evade', tell: act.tell, slip: false }); return true; }
    const x = hero.pos.x - f.pos.x, z = hero.pos.z - f.pos.z, l = Math.hypot(x, z) || 1; fighter.hurt(act.tell, f.damageMul(act.a), { x: x / l, y: 0, z: z / l }, act.a.knock ?? 2, p.real); if (!p.real) this.opens(TSUI.balsa); return true;
  }

  // ---- what he does to her
  parried(): void { if (this.f.st === 'stagger') this.b.enter('fight'); if (this.round === 1 && this.sure) return; if (this.round < 3) this.opens(TSUI.turned); }
  /** Check the same wall, short memory or final condition as the blow itself.
   * A parry she has on her wall won't open her either. */
  private reply(h: string): Weak {
    const last = this.round === 3, word = last ? 'Used before' : this.round === 2 ? 'Seen it' : 'On the card';
    const known = (move: string) => last ? this.landed.has(move) : this.round === 2 ? (this.debt.get(move) ?? 0) > 0 : this.cards.includes(move);
    const reason = this.round === 1 ? `${called(h)} is on her wall.` : last ? 'She needs a new blow.' : 'She saw that one.';
    if (this.f.fight.fighter.drawn === 'ranged') return { word, way: 'holster', line: `${reason} Switch to your blade.` };
    if (h !== 'heavy' && !known('heavy')) return { word, way: 'heavy', line: `${reason} Try a heavy blow.` };
    if (h !== 'cut' && !known('cut')) return { word, way: 'attack', line: `${reason} Pause, then try a light cut.` };
    if (last) return { word, way: 'dodge', line: 'Dodge until she tires or land a new blow.' };
    if (this.round === 2 || !this.sure) return { word, way: 'parry', line: 'Parry her cut. Strike while she’s open.' };
    return { word, way: 'dodge', line: 'Dodge her pair of cuts. Strike in the pause.' };
  }
  blow(b: Blow) {
    const h = this.name(b), plain = { poise: 0, knock: 0 };
    if (this.asksNew) { if (this.landed.has(h) && this.last_ < TSUI.waits) { this.knows(h, 'last'); return { ...plain, amount: 0, blocked: true, weak: this.reply(h) }; } return { ...plain, amount: this.f.maxHp }; }
    if (this.open > 0) { this.takes(h); return { ...plain, amount: this.kept(b.amount * TSUI.tells) }; }
    if (this.round === 1 && this.cards.includes(h)) { this.knows(h, 'card'); if (!this.f.act) this.quick = 'rap'; return { ...plain, amount: b.amount * TSUI.carded, blocked: true, weak: this.reply(h) }; }
    const owes = this.round === 2 ? this.debt.get(h) ?? 0 : 0; if (owes > 0) { this.debt.set(h, owes - 1); this.knows(h, 'eyes'); return { ...plain, amount: b.amount * TSUI.seen, blocked: true, weak: this.reply(h) }; }
    this.takes(h); return { ...plain, amount: this.kept(b.amount * (this.round === 3 ? TSUI.played : TSUI.free)) };
  }
  private name(b: Blow): string { return b.bolt ? 'shot' : b.drop ? 'drop' : this.o.habits.blow; }
  private takes(h: string): void { this.landed.add(h); if (this.round === 2) this.debt.set(h, TSUI.twice); }
  /** the last of it is never taken by the way: she keeps one to the end */
  private kept(amount: number): number { return this.round === 3 ? Math.min(amount, Math.max(0, this.f.hp - 1)) : amount; }
  struck(): void {
    if (this.round === 3 || this.f.hp > this.floor) return; this.round = (this.round + 1) as 2 | 3; this.open = 0; this.n = 0; this.rows = 0; this.quick = null; this.prop = null; this.lifts = null; this.plays = []; this.at = 0; this.wait = 0.9; this.hatT = this.round === 3 ? 1.6 : 1; this.b.drop(); this.begins(); this.tell({ type: 'round', round: this.round as 2 | 3 });
  }
  slips(): boolean { return false; }
  last(b: Blow): boolean { quits(this.f); this.look.stance = 'done'; this.prop = null; this.tell({ type: 'beaten', by: this.name(b) }); return true; }
  out(): void { this.look.stance = 'done'; this.b.face(this.hero, 2); this.b.move(); }
}
export const tsuiKind = (o: TsuiSetup, made?: (m: Tsui) => void): OwnKind => ({
  id: 'tsui', family: 'hired', name: 'Tsui', zh: '', levels: [1, 20], outline: 'Knee pads and a pencil behind her ear, a wooden sword held like a pointer.', asks: 'Do what you never do.',
  hp: 15, speed: TSUI.pace[0], keep: TSUI.keeps, poise: 1000, radius: 0.34, height: 1.68, elite: true, attacks: Object.values(TSUI_BLOWS),
  mind: (f: Foe, b: Grip) => { const m = new Tsui(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Tsui, there; `foe.wake()` begins it */
export function tsuiIn(fight: Fight, level: number, at: Vec, facing: number, o: TsuiSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; tsui: Tsui } {
  let tsui!: Tsui; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: tsuiKind(o, (m) => { tsui = m; }), facing, committed: true }); return { foe, tsui };
}
