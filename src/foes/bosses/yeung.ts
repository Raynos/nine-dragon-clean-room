// Yeung, the steward of the Four Towers (story-v2/bosses-and-zone.md): the rules of his fight, with no renderer. Level 16. Each of them holds a full cup in the left
// hand. Whoever spills gives the other one a free cut: so no dash, no jump, no heavy blow. Turning a cut aside, walking, light cuts: the smallest move that works.
//   Round one    the gallery. Long slow cuts that invite a dash. His tea leans away from the way he is about to go. Three turned aside, and he has to steady it.
//   Round two    the house goes on: maids and footmen cross with trays. Who walks into one has spilt; they themselves stop for anybody who stands in the way.
//   Round three  the hall table. He puts his cup down and takes the sword in both hands. The hero may put his down too, or keep it full to the end.
import { COUNTER } from '../../combat/data';
import type { Weak } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick;
export const YEUNG = {
  /** What rocks a cup, 1 is over the lip: a light cut, a blow turned aside; each second of a sprint. It comes to rest at so much a second */
  rocks: { cut: 0.13, turned: 0.1, sprint: 1.1, calms: 0.45 },
  /** s until somebody has filled his cup again: so long nothing can be spilt */
  dry: 5,
  /** what rocks Yeung's: a cut of his turned aside, a cut into the air, a blow he had to stop. And s he needs to steady it */
  his: { turned: 0.36, missed: 0.24, stopped: 0.05 }, steadies: 2.9,
  /** s he stands open after his three quick ones */
  after: 2.3,
  /** what gets through while he is not open, and while he is */
  through: 0.3, tells: 1.35,
  /** m he keeps; m/s in each round; s between two blows in each round */
  keeps: 2.2, pace: [1.7, 1.9, 2.8], rests: [0.75, 0.6, 0.28],
  /** those with the trays: m/s, m from him where they stop, m where he has walked into one, and at what speed of his own (m/s); s from the door's opening to the first step, and between two */
  staff: { pace: 1.35, stops: 1.5, knocks: 0.62, walks: 1.2, door: 1.2, every: 3.4, /** and so many times as long with only servants on their stair */ few: 1.7 },
  /** so near the table he can put his cup down (m) */
  table: 1.7,
  eases: [0.9, 0.5, 0.3],
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, does: 'parry', strike: 'arc', from: [0, 3.2], wind: 1.2, recover: 0.5, cd: 0.2, mul: 0.8, reach: 2.8, arc: 130, lunge: 0.7, lock: 0.2, knock: 1.5, ...o });
export const YEUNG_BLOWS: Readonly<Record<'long' | 'turn' | 'free' | 'first' | 'second' | 'third', Attack>> = {
  long: blow('long', 'A long cut', { wind: 1.45, mul: 0.98 }),
  turn: blow('turn', 'From the side', { wind: 1.1, mul: 0.82, arc: 150 }),
  free: blow('free', 'For the spilt tea', { wind: 0.72, mul: 0.84, lunge: 1.6, from: [0, 5], reach: 3 }),
  first: blow('first', 'Both hands', { wind: 0.85, recover: 0.15, mul: 0.7 }),
  second: blow('second', 'Both hands, again', { wind: 0.6, recover: 0.15, mul: 0.64, lunge: 1 }),
  third: blow('third', 'Both hands, the last', { wind: 0.78, recover: 0.4, mul: 0.87, lunge: 1.2 }),
};
/** what the hero does with his cup: full, spilt and not filled again yet, or put down on the table */
export type CupState = 'full' | 'dry' | 'down';
export type SpiltBy = 'dash' | 'jump' | 'heavy' | 'sprint' | 'hurt' | 'tray' | 'cut';
/** one of the house with a tray: where, which door, and whether they wait for somebody to let them by */
export interface Tray { door: number; at: Vec; u: number; facing: number; waits: boolean; /** s until the first step: the door stands open */ opens: number; knocked: boolean }
export type YeungEvent = { type: 'spilt'; by: SpiltBy } | { type: 'filled' | 'steadies' | 'puts' | 'down' } | { type: 'door'; door: number; at: Vec } | { type: 'round'; round: 2 | 3 } | /** `full`: he never spilt a drop and still holds it */ { type: 'beaten'; full: boolean };
export interface YeungSetup { /** the hall table */ table: Vec; /** where the house crosses: from a door to the other side */ ways: readonly { from: Vec; to: Vec }[]; /** nobody is on the servants' stair but servants: fewer cross */ few?: boolean; tries?: number; on?: (e: YeungEvent) => void }
const SPILLS: Partial<Record<string, SpiltBy>> = { dodge: 'dash', airdash: 'dash', zip: 'dash', dive: 'dash', glide: 'jump', vault: 'jump', mantle: 'jump' };

export class Yeung implements Mind {
  readonly look: Shown = { stance: 'cup', k: 0 };
  readonly dogged = true; readonly looms = 6;
  round: 1 | 2 | 3 = 1; /** s he is open */ open = 0;
  /** the hero's cup: how it stands, how near the lip the tea is, and how often he spilt */
  cup: CupState = 'full'; rock = 0; spilt = 0;
  /** his own, 0 to 1; and which way his tea leans: -1 to his left, 1 to his right. It leans away from where he is about to go */
  his = 0; lean = 0; readonly trays: Tray[] = [];
  private wait = 0.8; private n = 0; private side = 1; private owes = false; private dryT = 0; private airT = 0; private was = ''; private turned = false; private hit = false; private saw: Act | null = null; private next = 0; private door = 0; private begun = false; private sets = false;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: YeungSetup) {
    f.fight.on((e) => {
      if (this.over || !f.awake) return;
      if (e.type === 'swing') { /* (a plain cut right after a turned blow is a counter by itself: he asked for no heavy one) */ if (e.heavy && e.move !== COUNTER.id) this.spills('heavy'); else this.rocks(YEUNG.rocks.cut, 'cut'); } else if (e.type === 'parry' && e.tell.foe === f) this.rocks(YEUNG.rocks.turned, 'cut'); else if (e.type === 'hurt') { if (e.tell.foe === f) this.hit = true; this.spills('hurt'); }
    }, f);
  }
  private get over(): boolean { return !this.f.alive || this.f.yielded; }
  private get hero(): Vec { return this.f.fight.hero.pos; }
  private get far(): number { return Math.hypot(this.hero.x - this.f.pos.x, this.hero.z - this.f.pos.z); }
  private get floor(): number { return this.round === 3 ? 0 : Math.ceil(this.f.maxHp * (1 - this.round / 3)); }
  private tell(e: YeungEvent): void { this.o.on?.(e); }
  private begins(): void { const k = YEUNG.eases[Math.min(this.o.tries ?? 0, YEUNG.eases.length - 1)]!; this.f.change(Object.values(YEUNG_BLOWS).map((a) => ({ ...a, mul: a.mul * k })), YEUNG.pace[this.round - 1]!, this.floor); }

  // ---- the hero's cup
  private rocks(by: number, why: SpiltBy): void { if (this.cup !== 'full') return; this.rock += by; if (this.rock >= 1) this.spills(why); }
  /** over the lip: the other one has a free cut (but not for one that he has just had) */
  private spills(by: SpiltBy): void { if (this.cup !== 'full') return; this.cup = 'dry'; this.rock = 0; this.dryT = YEUNG.dry; this.spilt++; if (by !== 'hurt' && this.open <= 0) this.owes = true; this.tell({ type: 'spilt', by }); }
  /** may he put it down? In the last round, at the table */
  get may(): boolean { return this.round === 3 && !this.sets && this.cup !== 'down' && Math.hypot(this.hero.x - this.o.table.x, this.hero.z - this.o.table.z) < YEUNG.table; }
  puts(): boolean { if (!this.may) return false; this.cup = 'down'; this.rock = 0; this.owes = false; this.tell({ type: 'down' }); return true; }
  private held(): void {
    const { fight: { hero } } = this.f; if (this.cup === 'dry' && (this.dryT -= DT) <= 0) { this.cup = 'full'; this.rock = 0; this.tell({ type: 'filled' }); }
    const { st } = hero, by = st !== this.was ? SPILLS[st] : undefined; this.was = st; if (by) this.spills(by);
    // (a kerb is not a jump)
    this.airT = hero.grounded ? 0 : this.airT + DT; if (this.airT > 0.12 && hero.vel.y > 0) this.spills('jump'); if (hero.sprinting) this.rocks((YEUNG.rocks.sprint + YEUNG.rocks.calms) * DT, 'sprint'); this.rock = Math.max(0, this.rock - YEUNG.rocks.calms * DT);
  }

  // ---- the house
  private crosses(): void {
    const { ways } = this.o, S = YEUNG.staff, h = this.hero, { vel } = this.f.fight.hero; if (this.round === 2 && ways.length && (this.next -= DT) <= 0) { const door = this.door++ % ways.length, { from, to } = ways[door]!; this.next = S.every * (this.o.few ? S.few : 1); this.trays.push({ door, at: { ...from }, u: 0, facing: Math.atan2(to.x - from.x, to.z - from.z), waits: false, opens: S.door, knocked: false }); this.tell({ type: 'door', door, at: from }); }
    for (let i = this.trays.length - 1; i >= 0; i--) {
      const t = this.trays[i]!, { from, to } = ways[t.door]!; if (t.opens > 0) { t.opens -= DT; continue; }
      const dx = h.x - t.at.x, dz = h.z - t.at.z, d = Math.hypot(dx, dz) || 1, ahead = dx * Math.sin(t.facing) + dz * Math.cos(t.facing) > 0; t.waits = d < S.stops && ahead;
      // he is the one who walked: towards them, and not just past them
      if (d < S.knocks && !t.knocked && -(vel.x * dx + vel.z * dz) / d > S.walks) { t.knocked = true; this.spills('tray'); }
      if (!t.waits) { const long = Math.hypot(to.x - from.x, to.z - from.z); t.u += (S.pace * DT) / long; t.at.x = from.x + (to.x - from.x) * t.u; t.at.z = from.z + (to.z - from.z) * t.u; if (t.u >= 1) this.trays.splice(i, 1); }
    }
  }

  tick(): void {
    const { f } = this, { act } = f; if (!this.begun) { this.begun = true; this.begins(); } this.held(); this.crosses();
    if (!act) this.wait = Math.max(0, this.wait - DT); if (this.open > 0 && (this.open = Math.max(0, this.open - DT)) <= 0) { this.his = 0; this.n = 0; this.wait = 0.5; } this.his = Math.max(0, this.his - 0.02 * DT);
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; this.done(was); } if (act && act !== this.saw) { this.saw = act; this.turned = this.hit = false; }
    const to = act?.a.id === 'turn' ? -this.side : 0; this.lean += Math.max(-DT * 5, Math.min(DT * 5, to - this.lean));
    this.look.stance = this.open > 0 ? (this.round === 3 ? 'spent' : 'open') : this.sets ? 'puts' : act ? (this.round === 3 ? 'strikes both' : 'strikes') : this.round === 3 ? 'both' : 'cup'; this.look.k = this.his; this.look.spent = this.open > 0;
  }
  /** that blow is over: turned aside, or into the air, his own tea has moved */
  private done({ a, tell }: Act): void {
    if (this.open > 0 || !tell.struck) return; if (a.id === 'free') { this.owes = false; this.wait = 0.6; return; }
    if (this.round === 3) { this.n++; if (this.n >= 3) { this.n = 0; this.opens(YEUNG.after); } else this.wait = this.n === 0 ? YEUNG.rests[2] : 0.05; return; }
    this.n++; this.wait = YEUNG.rests[this.round - 1]!; if (!this.hit) this.stirs(this.turned ? YEUNG.his.turned : YEUNG.his.missed);
  }
  private stirs(by: number): void { if (this.round === 3 || this.open > 0) return; this.his = Math.min(1, this.his + by); if (this.his >= 1) { this.tell({ type: 'steadies' }); this.opens(YEUNG.steadies); } }
  private opens(secs: number): void { this.open = secs; this.owes = false; this.b.drop(); }

  fight(): boolean {
    const { f, b } = this, h = this.hero, d = this.far;
    if (this.sets) { const { table } = this.o, off = Math.hypot(f.pos.x - table.x, f.pos.z - table.z); if (off < 1.3 || !b.go(table, 3)) { this.sets = false; this.wait = 0.9; this.tell({ type: 'puts' }); } return true; }
    b.face(h, this.open > 0 ? 1.5 : 7); if (this.open > 0) return true; const near = f.fight.heroGround;
    if (this.owes) { if (d < 4.4) this.asks('free'); else b.go(near, 4); return true; }
    if (d > YEUNG.keeps + 0.7) { b.go(near, YEUNG.pace[this.round - 1]!); return true; } if (this.wait > 0) { if (d < 1.4) this.steps(-1, 1); return true; }
    if (this.round === 3) { this.asks(this.n === 0 ? 'first' : this.n === 1 ? 'second' : 'third'); return true; }
    if (this.n % 3 === 2) { this.side = this.n % 2 ? 1 : -1; this.asks('turn'); } else this.asks('long'); return true;
  }
  private asks(id: keyof typeof YEUNG_BLOWS): void { this.b.rest(id, 0); this.b.ask(id, { blind: true, far: true }); }
  /** away from him or to him */
  private steps(k: number, speed: number): void { const d = this.far || 1; this.b.step((this.hero.x - this.f.pos.x) / d * k, (this.hero.z - this.f.pos.z) / d * k, speed); }
  /** the cut from the side: first the tea leans, then he goes the other way, round him */
  during(act: Act, left: number): void {
    if (act.a.id !== 'turn' || left > 0.75 || left < 0.3) return; const { f } = this, d = this.far || 1, x = (this.hero.x - f.pos.x) / d, z = (this.hero.z - f.pos.z) / d; this.b.step(z * this.side, -x * this.side, 3);
  }
  parried(): void { this.turned = true; if (this.f.st === 'stagger') this.b.enter('fight'); }
  private guard(): Weak {
    if (this.sets) return { word: 'At the table', way: 'walk', line: 'Follow him to the table. Keep your cup level.' };
    if (this.f.fight.fighter.drawn === 'ranged') return { word: 'Guard up', way: 'holster', line: 'Draw your blade to parry his cuts.' };
    const { act } = this.f;
    if (act?.a.id === 'free' ? !act.tell.struck : this.owes) return { word: 'Spilt tea', way: 'parry', line: 'Parry the free cut he gets for the spill.' };
    if (this.round === 3) return { word: 'Both hands', way: 'parry', line: 'Parry his cuts. Strike after the third.' };
    return { word: 'Cup guard', way: 'parry', line: 'Parry to rock his tea. Cut as he steadies it.' };
  }
  blow(b: Blow) { return this.open > 0 ? { amount: b.amount * YEUNG.tells, poise: 0, knock: 0 } : { amount: b.amount * YEUNG.through, poise: 0, knock: 0, blocked: true, weak: this.guard() }; }
  struck(_: Blow, blocked: boolean): void {
    if (blocked) this.stirs(YEUNG.his.stopped); if (this.round < 3 && this.f.hp <= this.floor) { this.round = (this.round + 1) as 2 | 3; this.open = 0; this.his = 0; this.n = 0; this.wait = 1; this.owes = false; this.next = 0.4; this.b.drop(); this.begins(); this.sets = this.round === 3; this.tell({ type: 'round', round: this.round as 2 | 3 }); }
  }
  slips(): boolean { return false; }
  last(): boolean { quits(this.f); this.owes = false; this.look.stance = 'done'; this.tell({ type: 'beaten', full: this.spilt === 0 && this.cup === 'full' }); return true; }
  out(): void { this.look.stance = 'done'; this.b.face(this.hero, 2); this.b.move(); }
}
export const yeungKind = (o: YeungSetup, made?: (m: Yeung) => void): OwnKind => ({
  id: 'yeung', family: 'company', name: 'Yeung', zh: '', levels: [1, 20], outline: 'A black jacket, white hair cut short, a cup in the left hand that never moves.', asks: 'Turn his cuts aside, and do not spill.',
  hp: 16, speed: YEUNG.pace[0], keep: YEUNG.keeps, poise: 1000, radius: 0.34, height: 1.76, elite: true, attacks: Object.values(YEUNG_BLOWS),
  mind: (f: Foe, b: Grip) => { const m = new Yeung(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Yeung, there; `foe.wake()` begins it */
export function yeungIn(fight: Fight, level: number, at: Vec, facing: number, o: YeungSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; yeung: Yeung } {
  let yeung!: Yeung; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: yeungKind(o, (m) => { yeung = m; }), facing, committed: true }); return { foe, yeung };
}
