// The city's own train as something he can stand and fight on: the nine cars on the railway that crosses the city from cliff to cliff, solid, with their
// roofs as one long floor for whoever fights there (rides/train.ts, the same cars as mission 2's). It goes as fast as whoever runs it says, and stops where
// a signal is against it: the line is 400 m and the train 170, so at full speed all of it is over in 24 s. No picture is made here.
import type { Fight } from '../combat/fight';
import type { Physics } from '../core/physics';
import { Ride, type Rides, type RideSpec } from '../core/rides';
import { CAR, CARS, coach, PITCH, RoofFight, Roofs } from './train';

/** the track in the city's metres: its middle, the top of its rails, and the two cliffs it comes out of */
export const TRACK = { z: -0.7, y: 278.05, from: -205, to: 204 } as const;
/** its roofs over the rails, as they are drawn (districts/kitchen-line/train.ts), and so its floor (m) */
const TOP = 4.27, FLOOR = TRACK.y + TOP - CAR.roof;
/** the line goes on so far into the rock at both ends: all of it can be in there (m) */
const ROCK = 240, WEST = TRACK.from - ROCK, EAST = TRACK.to + ROCK;
/** the first car's middle is so far ahead of the train's (m) */
export const AHEAD = ((CARS - 1) / 2) * PITCH;
/** nobody rides into the rock: his car stops with its end so far before it (m) */
const CLEAR = 7;

const spec = (speed: () => number): RideSpec => ({
  id: 'city-train', kind: 'rail', loop: false, corners: [{ x: WEST, y: FLOOR, z: TRACK.z }, { x: EAST, y: FLOOR, z: TRACK.z }],
  stops: [{ id: 'west', at: { x: WEST + AHEAD + PITCH, y: FLOOR, z: TRACK.z } }, { id: 'east', at: { x: EAST - AHEAD - PITCH, y: FLOOR, z: TRACK.z } }], car: coach(), cars: CARS, pitch: PITCH, speed,
});

export class CityTrain {
  readonly ride: Ride; readonly roofs: Roofs; private readonly all: RoofFight;
  /** m/s that it is to go; 0: a signal is against it */ pace = 0;
  /** where the middle of the train is to stand (x); null: it goes on */ private signal: number | null = null;
  /** `x`: the middle of the train as it begins. It goes east */
  constructor(private readonly phys: Physics, private readonly rides: Rides, readonly fight: Fight, x: number) {
    this.ride = new Ride(phys, spec(() => this.may())); this.roofs = new Roofs(this.ride); this.all = new RoofFight(fight, this.roofs);
    this.ride.place(x - WEST, 1); rides.rides.push(this.ride); phys.refreshQueries();
  }
  /** the middle of the train */
  get x(): number { return WEST + this.ride.s; }
  get v(): number { return this.ride.v; }
  /** he stands on it, or leaps over it */
  get aboard(): boolean { return this.all.aboard; }
  /** it goes on at `pace`, and stops with its middle at `x` if that is said */
  goes(pace: number, x: number | null = null): void { this.pace = pace; this.signal = x; }
  halts(): void { this.pace = 0; }
  /** How fast it may go now: slower and slower before its signal, and before the rock when he is on it. With the same brake as the ride's own, a little sooner */
  private may(): number {
    const ends = [this.signal]; const { aboard } = this.ride; if (aboard !== null) ends.push(TRACK.to - CLEAR - CAR.hz - (AHEAD - aboard * PITCH));
    let v = this.pace; for (const at of ends) if (at !== null) { const left = at - this.x; v = Math.min(v, left < 0.02 ? 0 : Math.max(0.12, Math.sqrt(2 * BRAKES * left))); } return v;
  }
  /** right after the rides have moved: whoever fights on it, and their shots, go along */
  moved(): void { this.all.moved(); }
  end(): void { const i = this.rides.rides.indexOf(this.ride); if (i >= 0) this.rides.rides.splice(i, 1); this.ride.aboard = null; for (const c of this.ride.cars) { this.phys.platforms.delete(c.body); this.phys.removeBody(c.body); } }
}
/** m/s2: gentle, for men stand on the roofs */
const BRAKES = 0.8;
