// D17, Sparrow Town: the public stair up the east wall, from the bird market to the ring road, 126 m. (The ten lines of the district are in ../sparrow-town.)
// What is true only here: two ropes of red lanterns hang down its whole face, and the half-way terrace belongs to those who take a toll.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { COUNTER } from './counter';
import { GAP, LEVELS, on, TO, type Level } from './where';

const RAD = Math.PI / 180, spot = (level: Level, a: number, b: number, turn: number): Mark => { const [x, z] = on(level, a, b); return { at: { x, y: LEVELS[level] + .05, z }, facing: turn * RAD }; }, [gx, gz] = on(3, (GAP[0] + GAP[1]) / 2, -7.2);
export const card: Card = {
  id: 'east-stairs', partOf: 'sparrow-town', number: 17, name: 'Sparrow Town', open: true, stops: { stop: 'East Stairs' },
  // (from over the market's first flight up; its first landing is the market's)
  box: { min: { x: 188, y: 126, z: 168 }, max: { x: 218, y: 254.5, z: 187.5 } }, walk: [{ min: { x: 189.6, y: 123.6, z: 169.2 }, max: { x: 216, y: 255, z: 184.4 } }],
  covers: stair,
  ways: [{ at: { x: 196.9, y: 124, z: 181.2 }, facing: -Math.PI / 2, wide: 2.9, high: 3.4, to: 'bird-market' }, { at: { x: gx, y: LEVELS[3], z: gz }, facing: TO.north * RAD, wide: GAP[1] - GAP[0], high: 3.4, over: 3, to: 'swallow-walk' }, { at: { x: 214.6, y: LEVELS[6], z: 174.2 }, facing: TO.east * RAD, wide: 2.6, high: 3, over: 3, to: 'station-road-end' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(2, 0, 4.6, TO.north), stop: spot(0, 0, 4.2, TO.north), noodles: spot(COUNTER.level, COUNTER.a - 1.35, COUNTER.b, TO.east), 'noodles-keeper': spot(COUNTER.level, COUNTER.a + .75, COUNTER.b, TO.west),
    camp: spot(3, 3, .2, TO.south), gorge: spot(4, -1.6, 2, TO.west), roofs: spot(6, -1.6, 2.4, TO.west), 'find 1': spot(2, 1.7, 5.4, TO.west), 'find 2': spot(3, 6.4, 5.4, TO.north), 'find 3': spot(5, 1.6, 5.2, TO.west),
  },
};
