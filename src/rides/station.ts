// A piece of plain ground with moving things on it, and somebody who plays there: what the six rides and the big doors share.
import type { Look } from '../actors/mover';
import type { FightControls } from '../combat/fighter';
import { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Action } from '../core/input';
import { Physics, type BoxCol } from '../core/physics';
import { Place, type Solid, type Tone } from '../core/place';
import { Rides, type RideSpec } from '../core/rides';
import { clamp } from '../core/rng';
import { M } from '../metrics';
import { Climber } from '../move/climber';
import { Deck } from '../move/deck';
import { Moves } from '../moves/moves';

const DT = M.tick;
export const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
/** a slab whose top is at y */
export const slab = (tone: Tone, x: number, y: number, z: number, hx: number, hz: number, thick = 0.4): Solid => ({ tone, x, y: y - thick / 2, z, hx, hy: thick / 2, hz });
export const wall = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Solid => ({ tone: 'wall', x, y, z, hx, hy, hz });

export interface Say { way: Action; say: string }
/** what a station does beside having rides */
export interface Works {
  /** before he moves: what the machine does, and which of his presses it takes for itself */
  before(c: FightControls): FightControls;
  after?(): void;
  /** after he fell: as it was */
  reset?(): void;
  say(): Say | null;
  /** he is where it takes him */
  there(p: Vec): boolean;
}
/** what every run tells */
export type Common = { type: 'fell' | 'up' | 'there' };
export interface Station<R> { solids: Solid[]; spawn: Vec; facing: number; specs: RideSpec[]; works(r: R): Works }

/** his own presses, less those the machine has taken */
export const without = (c: FightControls, still: boolean, taken: (a: Action) => boolean, forced: Action | null = null): FightControls => ({
  move: still ? { x: 0, y: 0 } : c.move, isHeld: (a) => !taken(a) && c.isHeld(a), heldFor: (a) => (taken(a) ? 0 : c.heldFor(a)), consume: (a, b) => a === forced || (!taken(a) && c.consume(a, b)),
});

export interface RunOptions { level?: number; seed?: number | string; guards?: boolean }
export class Run<Id extends string, E extends { type: string }> {
  readonly rides: Rides; readonly fight: Fight; readonly moves: Moves; readonly works: Works;
  time = 0; /** 0 clear to 1 black, for who draws */ black = 0; falls = 0; there = false;
  onTurn: ((by: number) => void) | null = null;
  /** two men on the lift's roof */ guards: boolean;
  aboard: () => boolean = () => false; carries: () => void = () => {};
  private ears: ((e: E | Common) => void)[] = []; private back = 0;
  constructor(readonly id: Id, readonly place: Place, readonly station: Station<Run<Id, E>>, o: RunOptions) {
    this.guards = o.guards ?? false; this.rides = new Rides(place.phys, station.specs);
    const hero = new Climber(place, station.spawn, station.facing); hero.umbrella = false;
    this.fight = new Fight({ place, hero, level: o.level ?? 4, seed: o.seed ?? id, nav: new Deck(this.rides.rides[0], 0, 0), aboard: () => this.aboard(), moved: () => { const by = this.rides.tick(hero); if (by) this.onTurn?.(by); this.carries(); } });
    const f = this.fight.fighter; hero.vital = { hp: 0, max: 0 }; Object.defineProperties(hero.vital, { hp: { get: () => f.hp, set: (v: number) => { f.hp = v; } }, max: { get: () => f.maxHp } });
    this.moves = new Moves(this.fight, { does: (x) => x === 'slide' }); this.fight.moves = this.moves; this.works = station.works(this);
  }
  static async on<Id extends string, E extends { type: string }>(id: Id, station: Station<Run<Id, E>>, o: RunOptions = {}): Promise<Run<Id, E>> {
    const phys = await Physics.create(), place = new Place(phys, { solids: station.solids, anchors: [], updrafts: [], labels: [], spawn: station.spawn });
    return new Run<Id, E>(id, place, station, o);
  }
  on(f: (e: E | Common) => void): void { this.ears.push(f); }
  tell(e: E | Common): void { for (const f of this.ears) f(e); }
  get hero(): Climber { return this.fight.hero as Climber; }
  tick(c: FightControls, look: Look): void {
    this.time += DT; const own = this.hero.dead ? without(c, true, () => true) : this.works.before(c);
    this.fight.tick(own, look); this.works.after?.();
    if (!this.there && !this.hero.dead && this.works.there(this.hero.pos)) { this.there = true; this.tell({ type: 'there' }); }
    this.rises();
  }
  private rises(): void {
    const { hero, fight, station } = this;
    if (!hero.dead && fight.fighter.alive) { this.black = Math.max(0, this.black - DT * 2.5); this.back = 0; return; }
    if (this.back === 0) { this.falls++; this.tell({ type: 'fell' }); }
    this.back += DT; this.black = clamp((this.back - 0.3) * 4, 0, 1); if (this.back < 1.6) return;
    this.works.reset?.(); fight.fighter.revive(); hero.revive(station.spawn, station.facing, fight.fighter.maxHp); fight.shield = false; this.there = false; this.back = 0; this.tell({ type: 'up' });
  }
}
