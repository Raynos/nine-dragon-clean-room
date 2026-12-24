// The upper galleries of the round tower beside the Foundry, at 100, 120, 142 and 164 m: where their gates, lamps and people are, and the plumb line that hangs through the whole tower. The tower, its shops,
// its stair and its bridges are the city's own. City metres; degrees round the tower's middle, 0 south and 90 east. (Every player loads the card, so nothing heavy here.)
import type { Vec } from '../../core/hook';
import { TOWER } from '../tower-rail';

/** One word opens it. It stays shut until it is walked by keys (tools/walks/round-tower.mjs) */ export const STANDS: boolean = false;
export const Y = 100;
/** a place on a gallery: so many degrees round, so far from the middle; the floor goes from 20.7 to the shops at 24.8 */
export const on = (deg: number, r: number, y: number): Vec => { const a = deg * Math.PI / 180; return { x: TOWER.x + Math.sin(a) * r, y, z: TOWER.z + Math.cos(a) * r }; };
/** Three of its four bridges end in nothing: a barred gate before each, where one sees the bridge through it. y, degrees. (The fourth, at 164 m and 67.5 degrees, leads on) */
export const GATES: readonly (readonly [y: number, deg: number])[] = [[100, 262.5], [120, 82.5], [142, 247.5]];
export const GATE = { r: 30.9, half: 3.9, high: 3.5 } as const;
/** lanterns on arms over the rail: at which corners of the ring, and their light */
export const LAMPS: readonly { y: number; at: readonly number[]; colour: readonly [number, number, number]; power: number }[] = [
  { y: 100, at: [30, 75, 180, 225, 285, 330], colour: [1, .45, .16], power: 30 }, { y: 120, at: [15, 60, 120, 165, 210, 255], colour: [1, .66, .3], power: 32 },
  { y: 142, at: [45, 90, 225, 285, 330], colour: [.5, .66, 1], power: 24 }, { y: 164, at: [90, 135, 195, 240, 285, 330], colour: [1, .8, .52], power: 34 },
];
/** The plumb line: where it hangs, how long it is down to the bob's tip, and its swing (degrees to each side, and the seconds of one swing there and back, which are those of a pendulum of that length) */
export const PLUMB = { y: 203, long: 106.5, swing: 1.9, secs: 20.7, /** the three legs it hangs from stand on the outer wall */ foot: 32.4, wall: 187.9 } as const;
/** how far it hangs over at a time, in metres per metre: along x and along z (its swing turns slowly round, as on every turning ball) */
export const leans = (s: number): readonly [x: number, z: number] => { const k = Math.tan(PLUMB.swing * Math.PI / 180) * Math.sin(s / PLUMB.secs * Math.PI * 2), a = s / 900 * Math.PI * 2 + .6; return [Math.sin(a) * k, Math.cos(a) * k]; };
