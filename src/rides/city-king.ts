// The Rail King on the roofs of the city's 6:10 (src/rides/king.ts is he himself). The line over the city is 400 m long and dead straight, so the train takes it there, and back, and there
// again, slowly, for as long as it lasts. What hangs over the roof at the height of a head are the arms of the signals beside the line: once he has lost a third of his health they go down
// before the train, one every 40 m, and who stands under one is struck. The King knows them all, and bows. No picture is made here (src/one/m2/rail-king.ts).
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { Climber } from '../move/climber';
import { Moves } from '../moves/moves';
import { AHEAD, TRACK, type CityTrain, type End } from './city-train';
import { KING, kingKind, kingOf, type Ground, type King } from './king';
import { BEAM, type Beam, type Course } from './line';
import { Passing, type PassEvent } from './passing';
import { CAR, NINE } from './train';

/** where the signals stand (x, in the city's metres): none by the platform of the station */
export const SIGNALS = [70, 30, -10, -50, -90, -130, -170] as const;
export const RIDE = {
  /** his health, in that of a common man: the ride does not end by itself here, so he is the measure of it */ hp: 8,
  /** (He is the boss of a new player's second hour. Counted with the hand that misses one sign in three: 17 of 40 beat him at the first go, all at the second. With the ride's own
   *  measure it took three or four, by keys too) */ eases: { bite: [0.5, 0.42, 0.36], waits: [1.2, 1.35, 1.5] },
  /** what an arm costs him, from try to try, as a share of his health. (On the ride it is a third, but there one hears each beam come for half a minute) */ arm: [0.2, 0.15, 0.12],
  /** s: whoever is set before him again within so long after the last time has not lost twice (the roof itself does it after a fall, and a lost beat may too) */ once: 3,
  /** m/s; how long it stands before it goes back (s) */ pace: 5, waits: 2.5,
  /** an arm goes down when he is nearer to it than this, but not when he is so near that he could not see it come, and up again when he is further off than that (m); and it takes so long (s) */
  sees: 52, late: 17, past: 60, falls: 1.1,
} as const;
/** 0 up, 1 down over the roof */
export interface Arm { readonly x: number; k: number; down: boolean }
export type KingEvent = PassEvent | { type: 'part'; part: Ground['part'] } | { type: 'yields' } | /** Tao is on the roof before him again, after a fall */ { type: 'again' } | { type: 'turns'; to: End } | /** an arm begins to go down, there */ { type: 'arm'; at: Vec };

/** how high an arm hangs over the floor of a car: its middle (m) */ export const HANGS = CAR.roof + (BEAM.low + BEAM.high) / 2;
const TICK = M.tick;
/** where the middle of the train is with car nine before the rock at either end: it stops there with nobody on it too */
const ENDS: Readonly<Record<End, number>> = { west: TRACK.from + 7 + CAR.hz + AHEAD, east: TRACK.to - 7 - CAR.hz + AHEAD };
export class CityKing {
  foe!: Foe; readonly passing: Passing; readonly moves: Moves; readonly arms: Arm[] = SIGNALS.map((x) => ({ x, k: 0, down: false }));
  /** how often he has thrown him off, or down */ falls = 0; /** how many arms he has gone under in this try */ ducked = 0;
  /** the way it goes now */ way: End; private wait: number = RIDE.waits; private readonly before: Fight['moves']; private part: Ground['part'] = 'first'; private left = 1; private told = false; private fell = false; private over = false; private readonly course: Course; private since = 0;
  constructor(readonly train: CityTrain, readonly fight: Fight, readonly level: number, private readonly on: (e: KingEvent) => void = () => undefined) {
    const { ride } = train, { x } = ride.cars[NINE]!.pose; this.way = x > -90 ? 'west' : 'east';
    this.before = fight.moves; const had = this.before instanceof Moves ? this.before.knows : null; this.moves = new Moves(fight, { does: (id) => id === 'slide' || id === 'duck' || id === 'brace' || !!had?.does(id) }); fight.moves = this.moves;
    const king = this, open = { id: 'over the city', sort: 'open' as const, from: -1e4, to: 1e4 }, none = (): number => 0;
    this.course = { crossings: 3, power: true, points: [], length: 0, stretches: [open], get beams() { return king.beams; }, start: 0, begins: 0, end: 0, bank: none, limit: none, fall: none };
    this.passing = new Passing(fight, this.moves, ride, this.course); this.passing.way = this.sign; this.passing.takes = RIDE.arm[0]; this.passing.on((e) => { if (e.type === 'ducked') this.ducked++; if (!this.over) this.on(e); }); this.comes();
  }
  private get hero(): Climber { return this.fight.hero as Climber; }
  private get sign(): 1 | -1 { return this.way === 'west' ? -1 : 1; }
  get mind(): King { return kingOf(this.foe)!; }
  get yielded(): boolean { return this.foe.yielded; }
  get share(): number { return clamp(this.foe.hp / this.foe.maxHp, 0, 1); }
  /** s until an arm is over him, and he isn't down yet: 1.3 at most; null: nothing to press for */
  get due(): number | null { const { passing, hero } = this, due = hero.dead || !hero.grounded || passing.duck.run ? null : passing.due(hero.pos); return due && due.t < 1.3 && due.t > 0.1 ? due.t : null; }
  /** for a beat's `prompt`: the first three arms of every try, for as long as there is time to press it */
  get asks(): { press: 'dodge'; text: string } | null { return !this.yielded && this.ducked < 3 && this.due !== null ? { press: 'dodge', text: 'Get down' } : null; }
  /** the arms that are down, or on their way down, in the order in which they come */
  private get beams(): readonly Beam[] {
    const { ride, x } = this.train, zero = x - ride.s, { sign } = this, all = this.arms.filter((a) => a.down).map((a): Beam => this.known.get(a)?.s === sign * (a.x - zero) ? this.known.get(a)! : (this.known.set(a, { s: sign * (a.x - zero), x: a.x, gantry: true }), this.known.get(a)!)); return all.sort((a, b) => a.s - b.s);
  }
  private readonly known = new Map<Arm, Beam>();
  private get ground(): Ground { return { part: this.part, withBeams: this.part !== 'first', twice: this.part === 'third', high: 0 }; }

  /** he stands before him on the last roof, on the side the train goes to */
  private comes(): void {
    const { train, sign, fight } = this, at = train.roofs.point(NINE, 0, sign * 3.4); this.foe = fight.spawn('red_pole', this.level, at, { nav: train.roofs, facing: train.ride.cars[NINE]!.pose.yaw + (sign > 0 ? Math.PI : 0), own: kingKind(this.level, this.passing, () => this.ground, () => this.falls, RIDE.hp, RIDE.eases) });
    this.foe.hp = Math.max(1, Math.round(this.foe.maxHp * this.left));
  }
  /** where Tao stands when it begins, and begins again; the other one is before him */
  get mine(): { at: Vec; facing: number } { const { train, sign } = this, p = train.roofs.point(NINE, 0, sign * -3); return { at: { ...p, y: p.y + 0.04 }, facing: train.ride.cars[NINE]!.pose.yaw + (sign > 0 ? 0 : Math.PI) }; }
  begins(): void { this.foe.wake(); this.train.goes(this.way, RIDE.pace, ENDS[this.way]); }
  /** He was thrown off, or down, and stands at `mine` again: the King is before him again, keeps his wounds, and is a little kinder */
  again(): void {
    const { foe, fight } = this; if (!this.falls || this.since > RIDE.once) this.falls++; this.since = 0; this.ducked = 0; this.passing.takes = RIDE.arm[Math.min(this.falls, RIDE.arm.length - 1)]!; if (foe.gone || !fight.foes.includes(foe)) this.comes(); else { const p = this.train.roofs.point(NINE, 0, this.sign * 3.4); /* (a swing he was in is dropped by his own way: taken from him from outside, he would never swing again) */ foe.hold(0); foe.carry(() => p, 0); this.foe.hp = Math.max(1, Math.round(foe.maxHp * this.left)); }
    for (const a of this.arms) if (Math.abs(a.x - fight.hero.pos.x) < RIDE.late) a.down = false; this.foe.wake();
  }
  /** once a tick, after the train has moved and all that goes with it */
  tick(): void {
    const { train, foe, fight, passing, hero } = this; if (this.over) return; this.since += TICK;
    // (he fell to his death and has been set on the roof again: it goes on from there)
    if (hero.dead) this.fell = true; else if (this.fell && train.ride.aboard !== null) { this.fell = false; if (!foe.yielded) { fight.fighter.hp = fight.fighter.maxHp; this.again(); this.on({ type: 'again' }); } }
    const { x } = fight.hero.pos;
    if (foe.alive && !foe.yielded && !fight.fighter.down && !this.hero.dead) this.left = Math.min(this.left, this.share);
    const part = this.left <= KING.least.second + 0.004 ? 'third' : this.left <= KING.least.first + 0.004 ? 'second' : 'first'; if (part !== this.part) { this.part = part; this.on({ type: 'part', part }); }
    if (foe.yielded && !this.told) { this.told = true; this.on({ type: 'yields' }); }
    // (it stands before the rock at the end of the line: a moment, and back)
    if (train.v === 0 && train.left < 0.05 && foe.awake) { if ((this.wait -= TICK) <= 0) { this.wait = RIDE.waits; const to: End = this.way === 'west' ? 'east' : 'west'; if (!foe.yielded && train.goes(to, RIDE.pace, ENDS[to])) { this.way = to; passing.turns(this.sign); this.on({ type: 'turns', to }); } } } else this.wait = RIDE.waits;
    const armed = this.part !== 'first' && !foe.yielded;
    for (const a of this.arms) { const d = Math.abs(a.x - x), ahead = (a.x - x) * this.sign > 0; if (a.down) a.down = armed && d < RIDE.past; else if (armed && ahead && d < RIDE.sees && d > RIDE.late) { a.down = true; this.on({ type: 'arm', at: { x: a.x, y: TRACK.y + CAR.rails + HANGS, z: TRACK.z } }); } a.k = clamp(a.k + (a.down ? TICK : -TICK) / RIDE.falls, 0, 1); }
    passing.tick();
  }
  end(): void { if (this.over) return; this.over = true; this.passing.end(); if (this.fight.moves === this.moves) this.fight.moves = this.before; if (this.fight.foes.includes(this.foe)) this.fight.remove(this.foe); }
}
