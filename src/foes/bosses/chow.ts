// Chow, warden of nine hundred bunks (story-v2/bosses-and-zone.md): the rules of her fight, with no renderer. Coffin Row, level 8. She has never swung anything in her life:
// two bed-irons, elbows, and the aisle does the rest. What one learns here is to fight small.
//   Round one    the aisle. She walks straight up and stays: a tick on the bedpost tells the side, then eight light blows in three seconds. The first of them, met with the blade,
//                breaks the row. A wide cut bites a bedpost and sticks for half a second; the point does not.
//   Round two    over the top. Up through somebody's bunk, and all the curtains hang still but one: there she comes down. Whoever stood aside has her for a moment.
//   Round three  the washroom, and room to swing at last. She steps inside his arm, where a long sword does nothing. The heavy blow at that distance is the pommel: it makes room again.
import type { Weak } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick, THIRD = 1 / 3;
export const CHOW = {
  /** s from the tick on the bedpost to the first blow; how many blows a row has in each round */
  tick: 0.55, row: [8, 4, 5],
  /** so long her row is broken after its first blow met his blade (s) */
  breaks: 1.3,
  /** s between two rows; m/s */
  rests: [1.2, 0.8, 0.9], pace: [2.1, 2.3, 2.6],
  /** a wide cut in the aisle: stuck so long (s), and so much of it gets through */
  sticks: 0.5, bitten: 0.12,
  /** what gets through her irons, and while she is open */
  through: 0.45, open: 1.4,
  /** round two: up in so long, the curtain swings so long, and she is open so long after she came down on nobody; rows between two climbs */
  climbs: 0.6, swings: 1, /** and so much longer with the lamps back */ sooner: 1.35, lands: 1.7, rows: 1, bunk: 1.75,
  /** round three: she stands still so long; nearer than this (m) his sword does nothing; the pommel sends her so fast (m/s) and leaves her open so long (s) */
  enjoys: 1, /** and if he does not come in after her for so long, she comes out to him (s) */ waits: 12, inside: 1.45, shoved: 7, room: 1.9, /** and out of his arm her irons turn nearly all of it */ outside: 0.25,
  /** hands hold on to his sleeve when he has stood in one place so long (s), at most so often, and for so long */
  still: 3, hands: 7, sleeve: 0.45,
  eases: [1, 0.55, 0.17], /** with her nephews home */ home: 0.75,
} as const;
const STUCK: Weak = { word: 'Stuck', line: 'Wide cuts stick in the bedposts here. Parry her first iron, and cut while she stands open.' }, CLOSE: Weak = { word: 'Too close', line: 'She is inside your sword. A heavy blow makes room again.' };
const iron = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', does: 'parry', from: [0, 1.75], wind: 0.29, recover: 0.05, cd: 0.02, mul: 0.15, reach: 1.25, arc: 110, lunge: 0.35, stops: true, knock: 0.3, lock: 0.06, ...o });
export const IRONS: Readonly<Record<'left' | 'right' | 'elbow' | 'drop', Attack>> = {
  left: iron('left', 'Iron from the left', { wind: CHOW.tick, mul: 0.45 }), right: iron('right', 'Iron from the right', { wind: CHOW.tick, mul: 0.41 }), elbow: iron('elbow', 'Elbows and irons', { row: true, mul: 0.25 }),
  drop: iron('drop', 'Out of the top bunk', { does: 'dodge', from: [0, 60], wind: CHOW.swings, recover: 0.2, mul: 0.75, reach: 1.45, arc: 360, lunge: 0, knock: 4, heavy: true, lock: 0.2 }),
};

// ---------------------------------------------------------------- the hall
/** Four aisles side by side along z, bunks between them, a cross aisle at either end, and the washroom behind the northern one. In its own metres, the middle of the four at 0, 0 */
export const HALL = { aisle: 1.4, bunk: 1.8, long: 10, cross: 1.5, high: 2.55, tall: 6, bath: { wide: 6.4, deep: 6 }, door: 1.6, /** the way in */ entry: 1.4 } as const;
const PITCH = HALL.aisle + HALL.bunk, HALF = HALL.long / 2, END = HALF + HALL.cross, OUTER = 2 * PITCH;
export const AISLES: readonly number[] = [-1.5, -0.5, 0.5, 1.5].map((k) => k * PITCH);
/** where the door to the washroom is: at the head of the third aisle */
const DOOR = AISLES[2]!;
export class Hall {
  constructor(readonly middle: Vec, readonly yaw = 0) {}
  world(x: number, z: number): { x: number; z: number } { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { x: this.middle.x + x * c + z * s, z: this.middle.z - x * s + z * c }; }
  own(p: { x: number; z: number }): { x: number; z: number } { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = p.x - this.middle.x, dz = p.z - this.middle.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  /** in the washroom, over its sill */
  bath(p: { x: number; z: number }): boolean { const o = this.own(p); return o.z > END + 0.3; }
  /** in one of the four aisles, between the bunks: which; or -1 */
  aisle(p: { x: number; z: number }): number { const o = this.own(p); return Math.abs(o.z) > HALF ? -1 : AISLES.findIndex((x) => Math.abs(o.x - x) <= HALL.aisle / 2 + 0.05); }
  /** all that is solid: bunks and walls. The way in, at the foot of the third aisle, is open; `gate` shuts it for as long as it is about something */
  boxes(): BoxCol[] {
    const box = (...a: readonly [x0: number, x1: number, z0: number, z1: number, high: number]): BoxCol => this.box(...a), e = HALL.entry / 2;
    const w = OUTER + 0.2, b = HALL.bath.wide / 2, far = END + HALL.bath.deep, d = HALL.door / 2;
    return [
      ...[-1, 0, 1].map((k) => box(k * PITCH - HALL.bunk / 2, k * PITCH + HALL.bunk / 2, -HALF, HALF, HALL.high)), ...[-1, 1].map((k) => { const x = k * (AISLES[3]! + HALL.aisle / 2 + 0.45); return box(x - 0.45, x + 0.45, -HALF, HALF, HALL.high); }),
      box(-w, DOOR - e, -END - 0.2, -END, HALL.tall), box(DOOR + e, w, -END - 0.2, -END, HALL.tall), box(-w - 0.2, -w, -END, END, HALL.tall), box(w, w + 0.2, -END, END, HALL.tall), box(-w, DOOR - d, END, END + 0.2, HALL.tall), box(DOOR + d, w, END, END + 0.2, HALL.tall),
      box(DOOR - b - 0.2, DOOR - b, END, far, HALL.tall), box(DOOR + b, DOOR + b + 0.2, END, far, HALL.tall), box(DOOR - b, DOOR + b, far, far + 0.2, HALL.tall),
    ];
  }
  get gate(): BoxCol { return this.box(DOOR - HALL.entry / 2, DOOR + HALL.entry / 2, -END - 0.2, -END, HALL.tall); }
  private box(x0: number, x1: number, z0: number, z1: number, high: number): BoxCol { const p = this.world((x0 + x1) / 2, (z0 + z1) / 2); return { x: p.x, y: this.middle.y + high / 2, z: p.z, hx: (x1 - x0) / 2, hy: high / 2, hz: (z1 - z0) / 2, rot: { x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) } }; }
  /** the middle of the washroom */
  get tiles(): { x: number; z: number } { return this.world(DOOR, END + HALL.bath.deep / 2 + 0.3); }
  /** before the first bunk of the third aisle: where he comes in, and where she stands */
  get desk(): { x: number; z: number } { return this.world(DOOR, -HALF - 0.6); }
}

// ---------------------------------------------------------------- her
export type ChowEvent = { type: 'tick'; side: 'left' | 'right' } | { type: 'breaks' | 'sticks' | 'sleeve' | 'lands' | 'inside' | 'pommel' | 'beaten' } | { type: 'up' } | { type: 'curtain'; at: Vec } | { type: 'round'; round: 2 | 3 };
export interface ChowSetup { hall: Hall; tries?: number; /** her two nephews are home again: she fights less hard */ home?: boolean; /** the lodgers he helped keep their hands to themselves */ friends?: boolean; /** the lamps over the aisles are back: one sees the curtain stir so much sooner */ lamps?: boolean; on?: (e: ChowEvent) => void }
type Id = keyof typeof IRONS;
export class Chow implements Mind {
  readonly look: Shown = { stance: 'elbows', k: 1 };
  readonly dogged = true; readonly swivel = 10; readonly looms = 2.5;
  round: 1 | 2 | 3 = 1; /** s she is open */ open = 0;
  /** round two: 0 on the floor, 1 on her way up, 2 behind a curtain */ over: 0 | 1 | 2 = 0;
  private rest = 0.9; private left = 0; private side: 'left' | 'right' = 'left'; private rows = 0; private t = 0; private foot = 0; private spot: Vec | null = null; private saw: Act | null = null; private met = false; private bit = -9; private begun = false;
  private stood = 0; private stands: Vec | null = null; private hands = 4; private enjoys = 0; private there = false; private alone = 0; private balked = 0; private turn = 0; private close = false; private at = 0;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: ChowSetup) {
    f.fight.on((e) => {
      if (e.type === 'parry' && e.tell.foe === f) this.breaks();
      if (e.type === 'hurt' && e.tell.foe === f) this.met = true;
      if (e.type === 'clang' && this.narrow) { this.bit = f.fight.time; this.tell({ type: 'sticks' }); }
    }, f);
  }
  private get hero(): Vec { return this.f.fight.hero.pos; }
  private get far(): number { return Math.hypot(this.hero.x - this.f.pos.x, this.hero.z - this.f.pos.z); }
  private get narrow(): boolean { return this.o.hall.aisle(this.hero) >= 0; }
  private get floor(): number { return this.round === 3 ? 0 : Math.ceil(this.f.maxHp * (1 - this.round * THIRD)); }
  private tell(e: ChowEvent): void { this.o.on?.(e); }
  private begins(): void { const k = CHOW.eases[Math.min(this.o.tries ?? 0, CHOW.eases.length - 1)]! * (this.o.home ? CHOW.home : 1); this.f.change(Object.values(IRONS).map((a) => ({ ...a, mul: a.mul * k, wind: a.id === 'drop' && this.o.lamps ? a.wind * CHOW.sooner : a.wind })), CHOW.pace[this.round - 1]!, this.floor); this.left = 0; }
  private opens(secs: number): void { this.open = secs; this.left = 0; this.rest = 0; }
  /** the first of the row, met: the rest does not come */
  private breaks(): void { const id = this.f.act?.a.id ?? this.saw?.a.id; if (id !== 'left' && id !== 'right') return; this.met = true; this.opens(CHOW.breaks); this.tell({ type: 'breaks' }); }

  tick(): void {
    const { f, o: { hall } } = this, { act } = f;
    if (!this.begun) { this.begun = true; this.foot = f.pos.y; this.begins(); }
    this.open = Math.max(0, this.open - DT);
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; if (was.a.id === 'drop') { this.over = 0; this.spot = null; if (!this.met) this.opens(CHOW.lands); this.tell({ type: 'lands' }); } }
    if (act && act !== this.saw) { this.saw = act; this.met = false; }
    // (the cut that bit the post is over, and the post has the sword for half a second)
    if (this.bit === f.fight.time) { const { fighter } = f.fight; fighter.step(f.fight.hero.facing, 0.02, CHOW.sticks); }
    this.sleeves();
    if (this.round === 3) { const near = this.far < CHOW.inside && this.open <= 0; if (near && !this.close) this.tell({ type: 'inside' }); this.close = near; if (!this.there && hall.bath(this.hero) && hall.bath(f.pos)) { this.there = true; this.enjoys = CHOW.enjoys; } }
    if (act?.a.id !== 'elbow' && !this.left) this.look.as = undefined; this.look.stance = this.over === 1 ? 'climbs' : this.over === 2 ? 'hidden' : this.open > 0 ? 'open' : this.round === 3 && !this.there ? 'waits' : act ? 'strikes' : 'elbows'; this.look.k = this.open > 0 ? 0 : 1; this.look.spent = this.open > 0; this.look.spot = this.over === 2 ? this.spot : null;
  }
  /** whoever stands still between the curtains is held by the sleeve */
  private sleeves(): void {
    const h = this.hero; this.hands -= DT; if (this.o.friends || !this.narrow || this.round === 3) { this.stood = 0; return; }
    if (!this.stands || Math.hypot(h.x - this.stands.x, h.z - this.stands.z) > 0.5) { this.stands = { ...h }; this.stood = 0; return; }
    if ((this.stood += DT) > CHOW.still && this.hands <= 0) { this.hands = CHOW.hands; this.stood = 0; if (this.f.fight.fighter.step(this.f.fight.hero.facing, 0.02, CHOW.sleeve)) this.tell({ type: 'sleeve' }); }
  }

  fight(): boolean {
    const { f, b, o: { hall } } = this, h = this.hero, d = this.far;
    if (this.over === 1) { this.t += DT; b.put({ x: f.pos.x, y: this.foot + CHOW.bunk * Math.min(1, this.t / CHOW.climbs), z: f.pos.z }); if (this.t >= CHOW.climbs) this.hides(); return true; }
    if (this.over === 2) { if (!f.act && !b.ask('drop', { blind: true, far: true })) { this.t += DT; if (this.t > 1.5) this.falls(); } return true; }
    if (this.round === 3 && !this.there) { const p = hall.tiles; if (Math.hypot(p.x - f.pos.x, p.z - f.pos.z) > 0.4) b.go({ x: p.x, y: this.foot, z: p.z }, 3); else { b.face(h, 5); if ((this.alone += DT) > CHOW.waits) this.there = true; } return true; }
    if (this.enjoys > 0) { this.enjoys -= DT; b.face(h, 5); return true; }
    b.face(h, this.open > 0 ? 1.5 : 10); if (this.open > 0) return true;
    if (this.rest > 0) { this.rest -= DT; if (d > 1.15) b.go(f.fight.heroGround, CHOW.pace[this.round - 1]! * (this.round === 3 ? 1 : 0.7)); return true; }
    if (this.round === 2 && !this.left && this.rows >= CHOW.rows && hall.aisle(f.pos) >= 0) { this.rows = 0; this.over = 1; this.t = 0; this.tell({ type: 'up' }); return true; }
    if (d > IRONS.elbow.from[1] - 0.25) { b.go(f.fight.heroGround, CHOW.pace[this.round - 1]!); return true; }
    if (!this.left) { this.side = (this.turn * 7 + this.round) % 3 ? 'left' : 'right'; this.turn++; b.rest(this.side, 0); if (b.ask(this.side)) { this.balked = 0; this.left = CHOW.row[this.round - 1]! - 1; this.tell({ type: 'tick', side: this.side }); } else this.balks(); return true; }
    b.rest('elbow', 0); this.look.as = this.left % 2 ? 'elbow_l' : 'elbow_r'; const goes = b.ask('elbow'); if (goes) this.balked = 0; else this.balks(); if (goes && !--this.left) { this.rest = CHOW.rests[this.round - 1]!; this.rows++; } return true;
  }
  /** Near enough to strike and not let to, a bunk's corner between them: she stood there for ever. So she walks on round it, and the row is off */
  private balks(): void { if ((this.balked += DT) < 0.35) return; this.left = 0; if (this.far > 0.7) this.b.go(this.f.fight.heroGround, CHOW.pace[this.round - 1]!); }
  /** Behind which curtain: a step or two before him or behind him, in the aisle he is in */
  private hides(): void {
    const { f, o: { hall } } = this, o = hall.own(this.hero), i = AISLES.reduce((best, x, k) => (Math.abs(x - o.x) < Math.abs(AISLES[best]! - o.x) ? k : best), 0), side = this.at++ % 2 ? 1 : -1, z = clamp(o.z, -HALF + 0.6, HALF - 0.6), p = hall.world(AISLES[i]!, clamp(z + side * 0.5, -HALF + 0.5, HALF - 0.5));
    this.spot = { x: p.x, y: this.foot, z: p.z }; this.over = 2; this.t = 0; this.b.rest('drop', 0); this.b.put({ x: p.x, y: this.foot + CHOW.bunk, z: p.z }); this.tell({ type: 'curtain', at: this.spot }); void f;
  }
  private falls(): void { if (this.spot) this.b.put(this.spot); this.over = 0; this.spot = null; this.rest = 0.5; }
  during(act: Act, left: number): void { if (act.a.id === 'drop' && this.spot) this.b.put({ x: this.spot.x, y: this.foot + CHOW.bunk * clamp((left - 0.05) / 0.22, 0, 1), z: this.spot.z }); }
  aim(act: Act): boolean { return act.a.id === 'drop'; }
  move(): boolean { return this.over > 0; }
  parried(): void { if (this.f.st === 'stagger') this.b.enter('fight'); }
  blow(b: Blow) {
    const { f } = this, none = { amount: 0, poise: 0, knock: 0, blocked: true };
    if (this.over || (this.round === 3 && !this.there)) return none;
    if (this.narrow && f.fight.time - this.bit < 0.1) return { amount: b.amount * CHOW.bitten, poise: 0, knock: 0, blocked: true, weak: STUCK };
    if (this.open > 0 || this.enjoys > 0) return { amount: b.amount * CHOW.open, poise: 0, knock: 0 };
    // inside his arm nothing of a long sword finds her but the end of it
    if (this.round === 3 && this.far < CHOW.inside) { if (!b.heavy) return { ...none, weak: CLOSE }; this.b.drop(); this.b.shove(b.dx * CHOW.shoved, b.dz * CHOW.shoved); this.opens(CHOW.room); this.tell({ type: 'pommel' }); return { amount: b.amount * 0.5, poise: 0, knock: 0 }; }
    return { amount: b.amount * (this.round === 3 ? CHOW.outside : CHOW.through), poise: 0, knock: 0 };
  }
  struck(): void {
    const { f } = this; if (this.round === 3 || f.hp > this.floor) return;
    this.round = (this.round + 1) as 2 | 3; this.open = 0; this.rest = 0.8; this.rows = CHOW.rows; this.b.drop(); this.begins(); this.tell({ type: 'round', round: this.round as 2 | 3 });
  }
  slips(): boolean { return false; }
  last(): boolean { quits(this.f); this.look.stance = 'done'; this.tell({ type: 'beaten' }); return true; }
  out(): void { this.look.stance = 'done'; this.b.face(this.hero, 2); this.b.move(); }
}
export const chowKind = (o: ChowSetup, made?: (m: Chow) => void): OwnKind => ({
  id: 'chow', family: 'gang', name: 'Chow', zh: '', levels: [1, 20], outline: 'Small, grey hair in a knot, an iron as long as her forearm in either hand.', asks: 'Elbows in. The point goes where a wide cut sticks.',
  hp: 13.2, speed: CHOW.pace[0], keep: 0.9, poise: 1000, radius: 0.32, height: 1.55, elite: true, attacks: Object.values(IRONS) as Attack[],
  mind: (f: Foe, b: Grip) => { const m = new Chow(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Chow, there; `foe.wake()` begins it. The hall's `boxes()` have to stand before the ground is felt */
export function chowIn(fight: Fight, level: number, at: Vec, facing: number, o: ChowSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; chow: Chow } {
  let chow!: Chow; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: chowKind(o, (m) => { chow = m; }), facing, committed: true }); return { foe, chow };
}
export type { Id as ChowBlow };
