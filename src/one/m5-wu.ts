// Foreman Wu (missions/m01-m05.md, M5, "The boss"): the rules of her fight, with no renderer. She does not have to hurt him. She has a four-metre
// pole and stands behind a row that is live for good; she wakes the row behind him, and pushes him two steps towards it. In a straight fight
// nobody reaches her. While her thrust is spent she leans out over the lines, and from the yellow line, with his feet still, he can just reach her:
// that is the Inch, first on the red handle, then six times on her. Every one takes a foot off her pole, which is her health.
//
//   const wu = new WuFight(fight, { tries, cue: (name) => game.cue(name) });
//   wu.tick();            once a tick, after the fight's own;  wu.state is 'on', 'won' or 'lost'
//
// The hall runs to -z, in metres of its own: where it lies in the city, `door` says. The fight, its rows and its bodies are the city's. The row between the two of them is `front`; the one behind him is the one before it.
import type { Look } from '../actors/mover';
import type { Tell } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Vec } from '../core/hook';
import type { Nav } from '../foes/nav';
import { Doorway } from './m3/where';
import { angDiff, clamp } from '../core/rng';
import type { Attack } from '../foes/data';
import type { Foe } from '../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../foes/mind';
import { Hazards, heroOf, Row, type Body } from '../kit/hazards';
import { M } from '../metrics';
import { INCH } from '../moves/arts/inch';
import type { MoveLayer } from '../moves/layer';
import { Moves } from '../moves/moves';

const DT = M.tick;
export const HALL = {
  /** the rows, one after the other down the hall, and the last one, which only sings when it is over */ rows: [-22, -27, -32, -37, -42], last: -47.5,
  /** half their length and half their width (m) */ hx: 4.2, hz: 0.7,
  /** the red handle: so far to the side, and so far beyond the middle of its row */ handle: { x: 1.5, z: 1.2 },
} as const;
export const WU = {
  /** Inches she takes: two behind each of three rows */ takes: 6,
  /** her pole (m), and how much of it goes with each */ pole: 4, foot: 0.3,
  /** she stands so far behind the middle of the live row; and the end of her pole comes so far this side of it when she leans out */ home: 3, ends: 2.4,
  /** s that the row behind him is live for, after its second of singing */ live: 1.9,
  /** her warning, her rest after a thrust, and her breath before the next (s): at first, and with the last foot of the pole */ wind: [0.95, 0.72], open: [1.35, 1.05], breath: [4.4, 3.2],
  /** a thrust that hits him leaves her open for so much less: to take it is no way to stay near */ hit: 0.8, /** and for the second in a row, and every one after it, till he has answered one: cuts alone do not beat her */ again: 0.6, /** both, once he has lost to her twice */ mild: [1, 0.66] as readonly number[],
  /** a thrust turned aside leaves her open for so long (s) */ turned: 1.7,
  /** her push (m/s for 0.16 s: 1.8 m), and what it takes (against an ordinary blow) */ push: 11, mul: 0.36,
  /** after a live row has had him, none does it again for so long (s) */ spares: 2.6,
  /** so far from the middle of the row (m) a cut with still feet is an Inch */ line: 2.7,
} as const;
const mix = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

export type WuCue = 'stage-1' | 'stage-2' | 'stage-2-again' | 'strip-seen';
/** what the picture and the ear have to know */
export type WuEvent = 'handle' | 'inch' | 'blocked' | 'back' | 'station' | 'dark' | 'won';

export const kindOf = (o: Partial<OwnKind>): OwnKind => ({ family: 'works', zh: '', levels: [1, 20], outline: '', asks: '', speed: 3, keep: 4, poise: 999, radius: 0.35, height: 1.55, elite: true, attacks: [], hp: 6, ...o }) as OwnKind;
/** the handle, as something he can hit: it stands there and does nothing */
const handleOf = (touched: () => void): OwnKind => kindOf({ id: 'handle', name: 'Handle', radius: 0.3, height: 1.5, speed: 0, mind: () => ({ dogged: true, stays: true, look: {}, fight: () => true, blow: () => { touched(); return { amount: 0, poise: 0, knock: 0, blocked: true }; }, last: () => true }) });

class WuMind implements Mind {
  readonly look: Shown = { stance: 'level' };
  readonly dogged = true; readonly stays = true;
  swivel = 6;
  /** until when she is open, on the fight's clock */ openTo = -9;
  private wait = 1.2; /** so many of her thrusts have hit him in a row */ private took = 0; /** his health a tick ago */ private hp = 0; private woke = false; private saw: Act | null = null;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: WuFight) {}
  get open(): boolean { return this.f.fight.time < this.openTo; }
  /** over there, level with him across the hall. True: she is */
  private at(z: number, speed: number): boolean {
    const { f, b, w: { door } } = this, p = door.from(f.pos), dx = clamp(door.from(f.fight.hero.pos).x, -2.6, 2.6) - p.x, dz = z - p.z, d = Math.hypot(dx, dz), to = door.dir(dx, dz);
    if (d > 0.06) b.step(to.x / d, to.z / d, Math.min(speed, d * 8)); return Math.abs(dz) < 0.15;
  }
  tick(): void {
    const { f, b, w } = this, { act } = f, { hp } = f.fight.fighter;
    // (nothing breaks her: a push turned aside is a moment, and not a finisher)
    if (f.st === 'broken' || f.st === 'stagger' || f.st === 'down') b.enter('fight');
    if (act && act !== this.saw && act.tell.struck) { this.saw = act; this.took = hp < this.hp ? this.took + 1 : 0; this.openTo = f.fight.time + mix(WU.open, w.worn) * (this.took ? w.hit[Math.min(this.took, w.hit.length) - 1] : 1); this.again(mix(WU.breath, w.worn)); }
    this.hp = hp;
  }
  parried(): void { this.openTo = this.f.fight.time + WU.turned; this.again(mix(WU.breath, this.w.worn)); }
  /** out over the lines, as far as what is left of her pole asks for */
  during(): void { this.at(this.w.leanZ, 4.5); }
  fight(): boolean {
    const { f, b, w } = this, h = w.door.from(f.fight.hero.pos); b.face(f.fight.hero.pos, 8);
    if (w.state !== 'on' || this.open) return true;
    const there = this.at(w.homeZ, w.moving ? 6.5 : 3.6), far = h.z - w.frontZ; if (!there || !w.ready || far > 7 || far < -0.3) return true;
    if ((this.wait -= DT) > 0) return true;
    if (!this.woke) { this.woke = true; w.wake(); }
    // (he may stand off for as long as he likes: she keeps his row going, and waits)
    if (far < WU.ends + 0.45) b.ask('thrust', { far: true }); else if (w.behind.state === 'off') this.again(0.4);
    return true;
  }
  again(secs: number): void { this.woke = false; this.wait = secs; }
  /** Only the Inch, and only while she is spent. The pole is in the way of everything else */
  blow() {
    const { f, w } = this, inch = f.fight.fighter.act?.move.id === INCH.id;
    if (w.state === 'on' && inch && this.open && w.stage >= 2) { this.openTo = -9; this.b.drop(); this.b.enter('fight'); this.again(mix(WU.breath, w.worn)); w.inch(); return { amount: 1, poise: 0, knock: 0 }; }
    f.fight.emit({ type: 'clang' }); w.blocked(inch); return { amount: 0, poise: 0, knock: 0, blocked: true };
  }
  slips(): boolean { return false; }
  last(): boolean { return true; }
}

/** so long a press for an Inch waits until he can (s) */
const WAITS = 0.45;
/** The Inch without a lesson: at a live row, with his feet still, every cut is one, whether there is anybody to hit or not. (An ordinary cut would step in, on to it) */
class Line implements MoveLayer {
  constructor(readonly own: Moves, private readonly w: WuFight) {}
  /** when he last asked for a cut, on the fight's clock */
  private asked = -9;
  hands(c: FightControls, look: Look): FightControls {
    const p = this.own.hands(c, look), { fight } = this.w, still = Math.hypot(c.move.x, c.move.y) <= 0.3, { act } = fight.fighter, busy = !act && (!this.own.ready || fight.fighter.parrying > 0), h = fight.hero.pos, far = this.w.door.from(h).z - this.w.frontZ;
    if (this.w.state !== 'on' || far < 0.4 || far > WU.line || (!still && !busy) || (act && !this.own.ready)) { this.asked = -9; return p; }
    // (while he still turns her pole aside, or comes out of a dodge, the press waits for its turn: whoever answers at once would get the ordinary
    // cut in just those moments, and with it the step on to the lines. In the middle of a cut it does not wait: hammering the button is no way past her)
    if (this.own.lightly(p)) this.asked = fight.time;
    if (still && !busy && fight.time - this.asked < WAITS) { this.asked = -9; const at = this.w.aims, to = Math.atan2(at.x - h.x, at.z - h.z), eye = look.yaw + Math.PI; this.own.swing(INCH, Math.abs(angDiff(eye, to)) < 1.3 ? to : eye); this.own.did(INCH.id, null); }
    return { move: p.move, isHeld: (a) => p.isHeld(a), heldFor: (a) => p.heldFor(a), consume: (a, b) => a !== 'attack' && p.consume(a, b) };
  }
  after(): void { this.own.after(); }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean { return this.own.meets(tell, mul, d, heavy); }
  may(what: 'drop'): boolean { return this.own.may(what); }
}

export class WuFight {
  state: 'on' | 'won' | 'lost' = 'on';
  readonly door: Doorway; readonly rows: readonly Row[]; readonly last: Row; readonly hazards: Hazards; readonly foe: Foe; readonly handle: Foe;
  /** 1 the lines, 2 the pole, 3 lights out */ stage: 1 | 2 | 3 = 1;
  /** how much of her opening is left after a thrust that hits him, and after more of them in a row */ readonly hit: readonly number[];
  /** Inches she has taken */ taken = 0;
  /** which row is between them */ front = 1; /** the middles of the rows, in the hall's metres */ private readonly at = (i: number): number => HALL.rows[i]!;
  /** she is on her way behind the next row */ moving = false;
  /** the lamps are out */ dark = false;
  /** seconds he is still being thrown back for */ private thrown = 0;
  private readonly him: Body; private mind!: WuMind; private readonly thrust: Attack; private readonly ears: ((e: WuEvent) => void)[] = []; private readonly layer: Line; private readonly before: MoveLayer | null; private readonly told = new Set<WuCue>(); private heel = 0; private t = 0;
  constructor(readonly fight: Fight, private readonly o: { /** how often he has lost to her */ tries?: number; cue?: (name: WuCue) => void; level?: number; /** she stands there yet (the hall's metres), and has to get behind her row first */ from?: Vec; door?: Doorway; /** the ways on that floor, where the fight's own know none */ nav?: Nav } = {}) {
    const door = this.door = o.door ?? new Doorway(), { out } = door, { y } = fight.hero.pos, at = (x: number, z: number): Vec => ({ ...door.to(x, 0, z), y });
    this.hit = (o.tries ?? 0) >= 2 ? WU.mild : [WU.hit, WU.again];
    const row = (z: number): Row => new Row({ at: { ...at(0, z), y: Math.round(y * 10) / 10 }, hx: HALL.hx, hz: HALL.hz });
    this.rows = HALL.rows.map(row); this.last = row(HALL.last); this.hazards = new Hazards([...this.rows, this.last]); this.him = heroOf(fight, 2 + Math.min(3, o.tries ?? 0));
    // (two in a second and a half took two thirds of him: a row that has just had him gives him time to get off it)
    const { struck } = this.him; let last = -9; this.him.struck = (b) => { if (b.what === 'row' && fight.time - last < WU.spares) return false; const did = struck(b); if (did && b.what === 'row') last = fight.time; return did; };
    this.thrust = { id: 'thrust', name: 'A push', does: 'parry', strike: 'arc', from: [0, 9], wind: WU.wind[0], lock: 0.16, recover: WU.open[0], cd: 0.1, mul: WU.mul, reach: WU.pole + 1.2, arc: 20, knock: WU.push };
    this.foe = fight.spawn('cleaver_boy', o.level ?? 5, o.from ? at(o.from.x, o.from.z) : at(0, HALL.rows[1] - WU.home), { own: kindOf({ id: 'spear', name: 'Foreman Wu', attacks: [this.thrust], mind: (f, b) => (this.mind = new WuMind(f, b, this)) }), facing: out, committed: true, ...(o.nav ? { nav: o.nav } : {}) }); this.foe.wake();
    this.handle = fight.spawn('cleaver_boy', 1, at(HALL.handle.x, HALL.rows[1] - HALL.handle.z), { own: handleOf(() => { if (fight.fighter.act?.move.id === INCH.id) this.pulled(); }), facing: out, committed: true, ...(o.nav ? { nav: o.nav } : {}) }); this.handle.wake(); /* (a thing, not an enemy: no name over it, and not one of those that are left) */ this.handle.staged = true;
    this.before = fight.moves; this.layer = new Line(new Moves(fight, { does: () => false }), this); fight.moves = this.layer; if (o.from) this.moving = true; else this.rows[1].wake();
  }
  on(f: (e: WuEvent) => void): this { this.ears.push(f); return this; }
  private tell(e: WuEvent): void { for (const f of this.ears) f(e); }
  private say(c: WuCue): void { if (!this.told.has(c)) { this.told.add(c); this.o.cue?.(c); } }

  /** 0 at first, 1 with the last foot of the pole */
  get worn(): number { return clamp(this.taken / (WU.takes - 1), 0, 1); }
  get pole(): number { return WU.pole - WU.foot * this.taken; }
  get frontRow(): Row { return this.rows[this.front]; }
  /** (the hall's metres, as all of these) */ get frontZ(): number { return this.at(this.front); }
  get behind(): Row { return this.rows[this.front - 1]; }
  get homeZ(): number { return this.frontZ - WU.home; }
  /** in the first part she stays where he cannot get at her, and it is the handle he has to reach */
  get leanZ(): number { return this.frontZ - (this.stage === 1 ? WU.home : Math.max(1.05, this.pole - WU.ends)); }
  get ready(): boolean { return !this.moving && this.t > 1.5; }
  /** what a cut from the line goes to: the handle, then her */
  get aims(): Vec { return this.stage === 1 ? this.handle.pos : this.foe.pos; }
  /** he could get at her now */
  get open(): boolean { return this.stage >= 2 && this.mind.open; }
  /** mistakes his soles still pay for */
  get boots(): number { return this.him.boots ?? 0; }

  /** she lays the pole over to the row behind him */
  wake(): void { this.say('stage-1'); if (this.behind.state === 'off') this.behind.wake(WU.live); }
  private pulled(): void { if (this.stage !== 1 || this.moving) return; this.stage = 2; this.thrust.reach = this.pole; this.tell('handle'); this.goes(); }
  /** the row between them dies, and she goes back behind the next one, which wakes when she is over it */
  private goes(): void { this.frontRow.kill(); this.behind.kill(); this.front++; this.moving = true; this.mind.again(0.8); this.tell('station'); }
  /** he has reached her */
  inch(): void {
    this.taken++; this.foe.hp = Math.max(2, this.foe.maxHp * (1 - this.taken / WU.takes)); this.tell('inch'); if (this.taken === 1) this.say('stage-2-again');
    Object.assign(this.thrust, { reach: this.pole, wind: mix(WU.wind, this.worn), recover: mix(WU.open, this.worn) });
    if (this.taken >= WU.takes) { this.state = 'won'; for (const r of this.rows) r.kill(); this.tell('won'); return; }
    if (this.taken % 2 === 0) { if (this.taken === WU.takes - 2) { this.stage = 3; this.say('strip-seen'); } this.goes(); }
  }
  blocked(inch: boolean): void { this.tell('blocked'); if (!inch) this.scolds(); }
  private scolds(): void { if (this.heel <= 0) { this.heel = 9; this.say('stage-2'); } }

  /** once a tick, right after the fight's own */
  tick(): void {
    if (this.state !== 'on') { this.hazards.tick(DT, []); return; }
    const { fight, foe, door } = this, { hero, fighter } = fight, h = door.from(hero.pos), back = door.dir(0, 13); this.t += DT; this.heel -= DT;
    // (no counter after a parry: it would take him over the lines)
    fighter.counter = 0;
    if (this.moving) {
      const past = door.from(foe.pos).z < this.frontZ - HALL.hz - 0.2; if (past && this.frontRow.state === 'off') this.frontRow.wake();
      if (past && this.frontRow.state === 'on') { this.moving = false; if (this.stage === 3 && !this.dark) { this.dark = true; this.tell('dark'); } }
    }
    // over to her side, in the old way: the pole is there before he is
    if (this.thrown <= 0 && h.z < this.frontZ - 0.15 && this.frontRow.state !== 'off') { this.thrown = 0.5; this.tell('back'); this.scolds(); }
    if (this.thrown > 0) { this.thrown -= DT; fighter.act = null; if (h.z > this.frontZ + 1.6) { this.thrown = 0; hero.drive(0, 0); } else hero.drive(back.x, back.z); }
    // (in the air on the end of her pole the row does not get him as well)
    this.hazards.tick(DT, this.thrown > 0 ? [] : [this.him]);
    if (fighter.down || !fighter.alive) this.state = 'lost';
  }
  /** nothing of hers stays; she herself does, if she `stays` */
  stop(stays = false): void { this.layer.own.end(); if (this.fight.moves === this.layer) this.fight.moves = this.before; for (const f of [this.handle, ...(stays ? [] : [this.foe])]) if (!f.gone) this.fight.remove(f); }
}
