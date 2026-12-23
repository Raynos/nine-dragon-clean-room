// What the free city sounds like by itself, by height, and in each district as src/districts/heard.ts has it over that: before, it kept the last beat of the last mission, and whoever was new heard only the hum of a cellar.
//
// By measure (LUFS, ebur128): the town's file -35.6, the market's -28.1, the drips -26.1, wind -16.7, hum -15.0, the hum below -18.1; the page adds and takes
// about as much (slider, master, compressors). In the running game, on the square, bed and calm music together
// come to about -23, walking or not; while somebody speaks both step back by 8 dB (the bed also in a fight), and a voice comes out at -18.
import { HERE, onHim, type Street } from '../sound/city';
import { SLACK } from '../sound/ear';
import { HEIGHTS } from '../sound/score';
import type { Bed } from './beds';

/** in the order of the music's heights: under the city, its streets, high over them */
export const CITY: readonly Bed[] = [
  [{ below: 0.24, hum: 0.095, drips: 0.28, market: 0.28 }, 6],
  [{ market: 0.86, town: 0.8, hum: 0.095, below: 0.08 }, 6],
  [{ town: 1.6, wind: 0.135, market: 0.47, hum: 0.063, below: 0.063 }, 6],
];
/** of all of it, while somebody speaks or is after him */ export const SPEAKS = 0.4;

/** must what goes on by itself step back? */
export const stepsBack = (s: Pick<Street, 'at' | 'foes' | 'said' | 'quiet'>): boolean => !!s.said || s.quiet || onHim(s).length > 0;

export class CityBed {
  private band = -1; private bed: typeof HERE.bed = null; private low = false; private told = false;
  /** something else plays now: tell it anew when he is back */
  out(): void { this.told = false; }
  /** once a picture: what is to be heard, when it changes. (Somebody on a stair at the border does not make it jump to and fro) */
  hear(s: Pick<Street, 'at' | 'foes' | 'said' | 'quiet'>): Bed | null {
    const { at } = s;
    const is = HEIGHTS.filter((h) => at.y >= h.from).length - 1, low = stepsBack(s), { bed } = HERE; HERE.low = !!s.said || s.quiet;
    const past = this.band < 0 || !this.told || (is > this.band ? at.y >= HEIGHTS[this.band + 1]!.from + SLACK : is < this.band && at.y < HEIGHTS[this.band]!.from - SLACK), to = past ? is : this.band;
    if (this.told && to === this.band && low === this.low && bed === this.bed) return null;
    const secs = to === this.band && this.told && bed === this.bed ? (low ? 0.3 : 1.8) : CITY[to]![1]; this.band = to; this.bed = bed; this.low = low; this.told = true;
    return [Object.fromEntries(Object.entries({ ...CITY[to]![0], ...bed }).map(([l, v]) => [l, v! * (low ? SPEAKS : 1)])), secs];
  }
}
