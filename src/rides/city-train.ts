// The city's own train as something he can stand and fight on: the nine cars on the railway that crosses the city from cliff to cliff, solid, with their
// roofs as one long floor for whoever fights there (rides/train.ts, the same cars as mission 2's). It goes as fast as whoever runs it says, and stops where
// a signal is against it: the line is 400 m and the train 170, so at full speed all of it is over in 24 s. No picture is made here.
import type { Fight } from '../combat/fight';
import { G_WORLD, type Physics, type RayHit } from '../core/physics';
import { Ride, type Rides, type RideSpec } from '../core/rides';
import { CarNine, hollow } from './car-nine';
import { CAR, CARS, coach, PITCH, RoofFight, Roofs } from './train';

/** the track in the city's metres: its middle, the top of its rails, and the two cliffs it comes out of */
export const TRACK = { z: -0.7, y: 278.02, from: -205, to: 204 } as const;
/** the first car's middle is so far ahead of the train's (m) */
export const AHEAD = ((CARS - 1) / 2) * PITCH;
/** where the middle of the train is while it stands at the platform, with its first car's nose at the eastern tunnel */
export const AT_PLATFORM = 189.3 - AHEAD;
/** the middles of its cars there (x), the first one first */
export const standing: readonly number[] = Array.from({ length: CARS }, (_, i) => AT_PLATFORM + AHEAD - i * PITCH);
/** It is on its way: then no other picture of it is drawn, neither the one at the platform nor the one that passes far off. `out`: that one is on its way (moving/train-line.ts). `wanted`: a mission may take the line next, so that one stays in the rock (zone/open/passing-train.ts) */
export const line = { taken: false, out: false, wanted: false };

const FLOOR = TRACK.y + CAR.rails;
/** the line goes on so far into the rock at both ends: all of it can be in there (m) */
const ROCK = 240, WEST = TRACK.from - ROCK, EAST = TRACK.to + ROCK;
/** nobody rides into the rock: his car stops with its end so far before it (m) */
const CLEAR = 7;
/** m/s2: gentle, for men stand on the roofs */
const BRAKES = 0.8;
export type End = 'west' | 'east';

const spec = (speed: () => number, railed: boolean): RideSpec => ({
  id: 'city-train', kind: 'rail', loop: false, corners: [{ x: WEST, y: FLOOR, z: TRACK.z }, { x: EAST, y: FLOOR, z: TRACK.z }],
  stops: [{ id: 'west', at: { x: WEST + AHEAD + PITCH, y: FLOOR, z: TRACK.z } }, { id: 'east', at: { x: EAST - AHEAD - PITCH, y: FLOOR, z: TRACK.z } }], car: coach(hollow(), railed), cars: CARS, pitch: PITCH, speed,
});

export class CityTrain {
  readonly ride: Ride; readonly roofs: Roofs; /** inside the last one */ readonly nine: CarNine; private readonly all: RoofFight;
  /** m/s that it is to go; 0: a signal is against it */ private pace = 0;
  /** where the middle of the train is to stand (x); null: it goes on */ private signal: number | null = null;
  private way: End = 'west';
  /** `x`: the middle of the train as it begins, standing; `railed`: with a low rail along its roofs */
  constructor(private readonly phys: Physics, private readonly rides: Rides, readonly fight: Fight, x: number = AT_PLATFORM, railed = false) {
    this.ride = new Ride(phys, spec(() => this.may(), railed)); this.roofs = new Roofs(this.ride); this.nine = new CarNine(this.ride); this.all = new RoofFight(fight, this.roofs, this.nine); rides.rides.push(this.ride); this.stands(x);
  }
  /** the middle of the train */
  get x(): number { return WEST + this.ride.s; }
  get v(): number { return this.ride.v; }
  /** he stands on it, or leaps over it */
  get aboard(): boolean { return this.all.aboard; }
  /** there at once, standing, with nobody aboard */
  stands(x: number): void { this.pace = 0; this.signal = null; this.ride.place(x - WEST, this.way === 'west' ? 0 : 1); this.phys.refreshQueries(); }
  /** it goes that way at `pace` (m/s), and stops with its middle at `x` if that is said. False: it still rolls the other way, so halt it first */
  goes(way: End, pace: number, x: number | null = null): boolean {
    const { ride } = this; if (way !== this.way && ride.v > 0.05) return false;
    this.way = way; this.pace = pace; this.signal = x; ride.at = null; ride.to = way === 'west' ? 0 : 1; return true;
  }
  halts(): void { this.pace = 0; }
  /** m that it may still go: to its signal, or, with him on it, until his own car is before the rock */
  get left(): number {
    const on = this.ride.aboard, dir = this.way === 'west' ? -1 : 1, ends: number[] = []; if (this.signal !== null) ends.push((this.signal - this.x) * dir);
    if (on !== null) { const his = this.x + AHEAD - on * PITCH, rock = dir < 0 ? TRACK.from + CLEAR + CAR.hz : TRACK.to - CLEAR - CAR.hz; ends.push((rock - his) * dir); }
    return Math.max(0, Math.min(Infinity, ...ends));
  }
  /** how fast it may go now: slower and slower before the end of what is left */
  private may(): number { const { left } = this; return Math.min(this.pace, left < 0.02 ? 0 : Math.max(0.12, Math.sqrt(2 * BRAKES * left))); }
  private readonly off = new Set<RayHit['collider']>();
  /** The cars that stand at the platform for ever are this train: while it is here they are not solid. Called now and then, for a district may come in again meanwhile */
  clears(): void {
    for (const x of standing) { const hit = this.phys.cast(x, FLOOR + CAR.roof + 0.4, TRACK.z, 0, -1, 0, 0.8, G_WORLD)?.collider; if (hit && Math.abs(hit.translation().x - x) < 0.05) { hit.setEnabled(false); this.off.add(hit); } }
  }
  /** right after the rides have moved: whoever fights on it, and their shots, go along */
  moved(): void { this.all.moved(); this.nine.moved(); }
  end(): void {
    for (const c of this.off) if (c.isValid()) c.setEnabled(true); this.off.clear();
const i = this.rides.rides.indexOf(this.ride); if (i >= 0) this.rides.rides.splice(i, 1); this.ride.aboard = null; for (const c of this.ride.cars) { this.phys.platforms.delete(c.body); this.phys.removeBody(c.body); } }
}
