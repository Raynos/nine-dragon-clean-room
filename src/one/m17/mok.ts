// General Mok (missions/m16-m20.md, M17): the rules of his fight, with no renderer. One plain sword, in its sheath until he means it. Watch the water: his back foot
// moves before his hand does, and the ring in the pool says WHEN.
//   cut     he waits, his hand near the hilt. Whoever starts a blow inside his reach is cut first. Whoever doesn't is come for: a ring, six tenths of a second, one cut.
//           Stop it, and he puts the sword away slowly: that is the opening, three light cuts
//   draw    now it goes home in half a second. Only a blow that has begun already is there in time: hold heavy, stand still, and let go as the ring comes
//   hers    the cut that killed his master, and no health bar. First the left hand by itself, slow. Then the cut he knows, and behind it the other one: plant his
//           feet, stop the first, AND KEEP HOLDING. It ends the first time he lives through both
//
//   const mok = new MokFight(fight, { at, tries, from, on });   mok.tick() once a tick, after the fight's own;   mok.goes() after the talk of the break
//   mok.state: 'on', 'won', 'lost'
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { foeHit } from '../../combat/balance';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Nav } from '../../foes/nav';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { M } from '../../metrics';
import type { MoveLayer } from '../../moves/layer';
import { Draw } from '../../moves/arts/draw';
import { Stop } from '../../moves/arts/stop';
import { Moves } from '../../moves/moves';

const DT = M.tick, THIRD = 1 / 3, LIVE = 0.1;
export const MOK = {
  /** inside this (m) nobody starts a blow before him; so near he comes; how fast he walks (m/s) */ reach: 3.5, keep: 2.7, pace: 1.5,
  /** he waits so long before he comes (s), from and to; and once somebody stands there with the whole of a heavy blow held back */ waits: [1.9, 3.3], sees: [0.15, 0.75],
  /** the sword goes home: after a cut that was stopped, by stage; after one that found him or nothing (s) */ home: [1.2, 0.5], after: 0.7,
  /** of his full health, whatever his level: the cut, the cut that is first, the left one alone, the second */ share: { cut: 0.11, first: 0.07, left: 0.05, hers: 0.1 },
  /** what a cut does to him while the sword goes home, and at least and at most (of his health): it takes four or five openings, whoever comes; how many Draws take him from two thirds to one */ soft: 1.2, cuts: [0.018, 0.028], draws: 4,
  /** nobody has found it after so long (s), and again after: he says it */ hint: 60, /** struck first so often in a row: it stands there */ early: 2,
  /** after the left one, and before he shows it again; how long he waits once the other is up (s) */ breath: 1.5, up: 1.3,
  /** a parry that has been held so long is the hold, and not a second press (s) */ holds: 0.22,
  /** lost never, once, twice: so much of his cuts is left, and so much slower they come */ eases: [1, 0.75, 0.5], slower: [1, 1.12, 1.25],
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, does: 'parry', strike: 'arc', from: [0, 4.4], wind: 0.6, lock: 0.12, recover: 0.35, cd: 0.05, mul: 1, reach: 3.9, arc: 110, knock: 4, ...o });
export const CUTS = {
  cut: blow('cut', 'The cut', { lunge: 0.9 }),
  left: blow('left', 'The left hand', { wind: 0.9, arc: 170, lunge: 0.6, recover: 0.6 }),
  hers: blow('hers', 'Behind it', { wind: 0.45, arc: 170, reach: 4.6, knock: 9, recover: 0.7 }),
} as const;
export type Stage = 'cut' | 'draw' | 'hers';
export type MokEvent =
  /** his back foot has moved: the water says so, `in` s before the blow */ | { type: 'ring'; at: Vec; in: number; blow: keyof typeof CUTS }
  /** he was cut before his own blow came */ | { type: 'first' }
  /** the sword goes home, in so long (s) */ | { type: 'home'; secs: number }
  | { type: 'stage'; stage: Stage } | { type: 'drew'; n: number } | { type: 'rushing' }
  /** he takes a pace away, and turns the sheath round: talk, then goes() */ | { type: 'break' }
  /** after the left one by itself */ | { type: 'hide' }
  /** both came: what became of the second */ | { type: 'second'; how: 'held' | 'pressed' | 'fell' | 'away' } | { type: 'won' };
export interface MokSetup { at: Vec; tries?: number; level?: number; /** where it goes on after it was lost */ from?: Stage; on?: (e: MokEvent) => void; /** the floor he walks on, where the fight's own ways know none */ nav?: Nav }
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), pick = <T>(l: readonly T[], i: number): T => l[Math.min(i, l.length - 1)]!;
const kindOf = (o: Partial<OwnKind>): OwnKind => ({ id: 'mok', name: 'General Mok', family: 'company', zh: '莫將軍', levels: [1, 20], outline: '', asks: '', speed: MOK.pace, keep: MOK.keep, poise: 999, radius: 0.4, height: 1.79, elite: true, attacks: [], hp: 8, ...o }) as OwnKind;

class MokMind implements Mind {
  readonly look: Shown = { stance: 'hilt', k: 0 }; readonly dogged = true; readonly stays = true; readonly swivel = 7; readonly looms = 6;
  /** s the sword still goes home for */ open = 0; private wait = 1.6; private saw: Act | null = null; private his: object | null = null; private held = false;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: MokFight) {}
  private get far(): number { return flat(this.f.pos, this.f.fight.hero.pos); }
  home(secs: number): void { this.open = secs; this.w.tell({ type: 'home', secs }); }
  rests(secs: number): void { this.wait = secs; }
  tick(): void {
    const { f, w, look } = this, { fighter } = f.fight, a = fighter.act;
    if (f.st === 'broken' || f.st === 'down' || f.st === 'stagger') this.b.enter('fight');
    this.open = Math.max(0, this.open - DT); if (f.act !== this.saw) { this.saw = f.act; if (f.act) w.tell({ type: 'ring', at: { ...f.pos }, in: f.act.tell.strikeAt - f.fight.time, blow: f.act.a.id as keyof typeof CUTS }); }
    // (whoever starts inside his reach is cut first; only a blow that is held back until it is whole is none yet)
    if (a !== this.his) { this.his = a; if (a && !a.hit.size && w.guards && this.open <= 0 && !f.act && this.far < MOK.reach && !(w.stage === 'draw' && a.move.heavy)) w.first(); }
    look.stance = w.stage === 'hers' ? 'left' : this.open > 0 ? 'home' : 'hilt'; look.k = this.open;
  }
  fight(): boolean {
    const { f, b, w } = this, { hero, rng } = f.fight, h = hero.pos, d = this.far; b.face(h, 5);
    if (!w.comes || this.open > 0) return true;
    // (the second one, at the heels of the first: it is one movement)
    if (w.second) { if (b.ask('hers', { far: true })) w.second = false; return true; }
    const full = w.draw?.full ?? false; if (full && !this.held) this.wait = Math.min(this.wait, rng.range(...MOK.sees)); this.held = full;
    this.wait -= DT; if (d > MOK.keep + 0.3) b.step((h.x - f.pos.x) / d, (h.z - f.pos.z) / d, MOK.pace * (d > 6 ? 2 : 1));
    if (this.wait <= 0 && d < 3.8 && f.fight.fighter.alive && !f.fight.fighter.floored && b.ask(w.stage === 'hers' && !w.both ? 'left' : 'cut', { far: true })) this.wait = rng.range(...MOK.waits);
    return true;
  }
  strike(act: Act): boolean {
    const { f, w } = this, { fighter } = f.fight, id = act.a.id as keyof typeof CUTS, was = act.hit, share = Math.min(MOK.share[id] * w.ease, id === 'left' ? Math.max(0, fighter.hp / fighter.maxHp - 0.02) : 1);
    if (!act.hit) act.hit = this.b.sweep({ ...act.a, mul: (share * fighter.maxHp * 1000) / foeHit(f.level, fighter.level, 1000) }, act.tell, f.pos, act.a.reach);
    if (act.hit && !was) { const hurt = w.took; w.took = false; if (f.act === act) w.landed(id, hurt); }
    if (act.t >= LIVE) { if (!act.hit) w.landed(id, false); act.over = true; } return true;
  }
  /** (his blow is taken from him before he hears of it: `saw` still has it) */
  parried(near: boolean): void { if (!near) return; const id = this.saw?.a.id as keyof typeof CUTS | undefined; this.b.drop(); this.b.enter('fight'); if (id) this.w.stopped(id); }
  blow(b: Blow) {
    const { w, f } = this, { fighter } = f.fight, none = { amount: 0, poise: 0, knock: 0, blocked: true };
    if (w.stage === 'draw' && fighter.act?.move.id === 'draw' && f.act) { this.b.drop(); w.drew(); return { amount: Math.ceil((f.maxHp * THIRD) / MOK.draws), poise: 0, knock: 0 }; }
    if (this.open > 0 && w.stage !== 'hers') return { amount: Math.max(MOK.cuts[0] * f.maxHp, Math.min(MOK.cuts[1] * f.maxHp, b.amount * MOK.soft)) * (b.bolt ? 0.5 : 1), poise: 0, knock: 0 };
    if (w.guards && !b.bolt && !f.act) w.first(); return none;
  }
  slips(): boolean { return false; }
  last(): boolean { return true; }
}

export class MokFight {
  state: 'on' | 'won' | 'lost' = 'on'; stage: Stage; readonly foe: Foe; mind!: MokMind;
  /** he has the health to be seen: there is no bar in the last part */ get bar(): boolean { return this.stage !== 'hers'; }
  /** he may come: not while they talk */ comes = true; /** the first and the second, and no longer the left by itself */ both = false; /** it follows now */ second = false;
  /** cut first so often, one after the other, without one of his turned aside in between: then the page says what to do */ early = 0;
  draws = 0; firsts = 0; lefts = 0; fell = 0; took = false; readonly ease: number;
  private readonly slower: number; private readonly before: MoveLayer | null; private readonly moves: Moves; private secs = 0; private quiet = 0;
  constructor(readonly fight: Fight, readonly o: MokSetup) {
    const n = o.tries ?? 0; /* (who has lost to him has been told, and is told again at once if he strikes first) */ this.early = Math.min(n, MOK.early - 1); this.ease = pick(MOK.eases, n); this.slower = pick(MOK.slower, n); this.stage = o.from ?? 'cut'; this.before = fight.moves;
    // (the Draw and the second hold are his to teach, so here they can be done before they are learnt; neither before its stage)
    const had = (fight.moves as { knows?: { does(id: string): boolean } } | null)?.knows; this.moves = new Moves(fight, { does: (id) => id === 'stop' || (id === 'draw' ? this.stage !== 'cut' : !!had?.does(id)) }); fight.moves = this.moves;
    this.foe = fight.spawn('cleaver_boy', o.level ?? 17, o.at, { own: kindOf({ attacks: this.cuts(), mind: (f, b) => (this.mind = new MokMind(f, b, this)) }), committed: true, ...(o.nav ? { nav: o.nav } : {}) });
    this.moves.listen((e) => { if (e.type === 'hurt' && e.tell.foe === this.foe) this.took = true; });
    this.foe.hp = Math.ceil(this.foe.maxHp * { cut: 1, draw: 2 * THIRD, hers: THIRD }[this.stage]); this.floor(); this.foe.wake(); this.comes = this.stage !== 'hers';
  }
  tell(e: MokEvent): void { this.o.on?.(e); }
  /** is he the one who is first, just now? Not once he shows hers */ get guards(): boolean { return this.state === 'on' && this.comes && this.stage !== 'hers'; }
  get draw(): Draw | null { return this.stage === 'draw' ? this.moves.arts.find((a): a is Draw => a instanceof Draw) ?? null : null; }
  private cuts(): Attack[] { return Object.values(CUTS).map((a) => ({ ...a, wind: a.wind * (a.id === 'hers' ? 1 : this.slower) })); }
  private floor(): void { this.foe.change(this.cuts(), MOK.pace, Math.ceil(this.foe.maxHp * (this.stage === 'cut' ? 2 : 1) * THIRD)); }
  /** what to press, while he has not found it by himself */
  get offer(): { text: string; press: 'heavy' | 'parry' } | null { return this.state !== 'on' ? null : this.stage === 'cut' && this.early >= MOK.early && this.mind.open <= 0 ? { text: 'Let him cut first, and parry', press: 'parry' } : this.stage === 'draw' && !this.draws && this.quiet > MOK.hint / 2 ? { text: 'Hold it back', press: 'heavy' } : this.stage === 'hers' && this.both && this.fell > 0 ? { text: 'Keep holding', press: 'parry' } : null; }
  /** cut before his own blow came */
  first(): void {
    const { fighter, hero } = this.fight, p = this.foe.pos, d = { x: hero.pos.x - p.x, y: 0, z: hero.pos.z - p.z }, l = Math.hypot(d.x, d.z) || 1; this.firsts++; this.early++; fighter.act = null; fighter.counter = 0; d.x /= l; d.z /= l;
    this.fight.freeze(5, this.foe); this.tell({ type: 'first' }); fighter.scathe('the first cut', MOK.share.first * this.ease * (this.firsts > 2 ? 1 : 0.5), d, 4, 'flinch'); this.mind.rests(1.2);
  }
  drew(): void { this.draws++; this.quiet = 0; this.fight.freeze(9, this.foe); this.tell({ type: 'drew', n: this.draws }); this.mind.home(1.1); }
  /** his cut met a blade */
  stopped(id: keyof typeof CUTS): void {
    this.early = 0;
    if (this.stage !== 'hers') return this.mind.home(this.stage === 'cut' ? MOK.home[0] * this.slower : MOK.home[1]);
    if (id === 'cut') { this.second = true; return; }
    if (id === 'left') { this.lefts++; this.shows(); return; }
    // (a second press turns it too, and he is not hurt; but it is not what he is to learn here, so he shows it again)
    const held = (this.moves.arts.find((a): a is Stop => a instanceof Stop)?.held ?? 0) >= MOK.holds; this.tell({ type: 'second', how: held ? 'held' : 'pressed' }); if (held) { this.state = 'won'; this.tell({ type: 'won' }); } else { this.fell++; this.mind.rests(MOK.up); }
  }
  /** it has landed, on him or on nothing */
  landed(id: keyof typeof CUTS, hurt: boolean): void {
    if (this.stage !== 'hers') { this.mind.home(MOK.after); return; }
    if (id === 'left') { this.lefts++; if (!hurt || this.lefts >= 2) this.shows(); else this.mind.rests(MOK.breath); return; }
    this.fell++; this.tell({ type: 'second', how: hurt ? 'fell' : 'away' }); this.mind.rests(MOK.up + (hurt ? 1 : 0));
  }
  private shows(): void { if (this.both) return; this.both = true; this.mind.rests(MOK.breath + 1.5); this.tell({ type: 'hide' }); }
  /** the talk of the break is over */
  goes(): void { if (this.stage === 'hers') { this.comes = true; this.mind.rests(1.2); } }
  tick(): void {
    if (this.state !== 'on') return; const { foe, fight } = this; this.secs += DT;
    if (this.stage === 'draw' && !this.draws && (this.quiet += DT) > MOK.hint) { this.quiet = MOK.hint / 2; this.tell({ type: 'rushing' }); }
    const at = foe.hp / foe.maxHp, next: Stage | null = this.stage === 'cut' && at <= 2 * THIRD + 0.002 ? 'draw' : this.stage === 'draw' && this.draws >= MOK.draws ? 'hers' : null;
    if (next && this.mind.open <= 0) { this.stage = next; this.quiet = 0; this.floor(); this.tell({ type: 'stage', stage: next }); if (next === 'hers') { this.comes = false; this.tell({ type: 'break' }); } else this.mind.rests(2); }
    if (fight.fighter.down || !fight.fighter.alive) this.state = 'lost';
  }
  /** nothing of his stays; he himself does, if he `stays` */
  stop(stays = false): void { this.moves.end(); if (this.fight.moves === this.moves) this.fight.moves = this.before; if (!stays && !this.foe.gone) this.fight.remove(this.foe); }
}
