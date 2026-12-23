// Porters' Row, the southern end of West Market (D2): from the brick portal past the hall where loads come in from the valley to where the road stops.
// Here Luk's porters live: they eat, buy rubber shoes, have their backs set and sleep over the tea house. A part of West Market that loads by itself.
import type { Card } from '../../zone/city/district';
import { SHELF, east, spot } from '../west-market/where';
import { DOWN } from './plan';

const RAD = Math.PI / 180;
const mark = (s: number, q: number, turn: number) => { const [x, y, z] = spot(s, q); return { at: { x, y: y + .05, z }, facing: turn * RAD }; };
export const card: Card = {
  open: true, fails: true, id: 'porters-row', partOf: 'west-market', number: 2, name: 'West Market',
  box: { min: { x: -250.4, y: 240, z: 174.4 }, max: { x: -212, y: 310, z: 250.4 } },
  walk: [{ min: { x: -250, y: 247, z: 172 }, max: { x: -219.6, y: 296, z: 192 } }, { min: { x: -237, y: 247, z: 190 }, max: { x: -221.2, y: 296, z: 250.4 } }],
  ways: [
    { ...mark(-36, -2, east(-36) + 90), wide: 8.4, high: 4.5, over: 8, to: 'west-market' },
    // the stair down begins here one day. (No district's name: the market halls it leads to are 200 m away, and a gate between two open districts has no shutter)
    { at: { x: DOWN.x, y: SHELF, z: DOWN.z }, facing: 90 * RAD, wide: DOWN.wide, high: DOWN.high, to: 'hall-stair' },
  ],
  // the four towers with all that hangs on their fronts, and what is painted before the hall
  covers: [{ min: { x: -247, y: 246, z: 190 }, max: { x: -228.5, y: 297, z: 241 } }, { min: { x: -250.2, y: 249.2, z: 171 }, max: { x: -239.6, y: 263, z: 186.6 } }],
  spots: {
    rise: mark(-46, 0, east(-46) - 90), hall: mark(-41, -4.6, east(-41) + 180), row: mark(-50, 0, east(-50) - 90), end: mark(-103, -1, east(-103) + 90), food: mark(-56.4, -4.9, east(-56) + 180), noodles: mark(-56.6, -5.3, east(-56) + 180), 'noodles-keeper': mark(-56.9, -7.7, east(-56)), shoes: mark(-68.6, -6.2, east(-68) + 180), tea: mark(-90, -5.85, east(-90) + 180), 'tea-keeper': mark(-90, -7.8, east(-90)),
    /** Luk's third camp: they hold the porters' water back */ cans: mark(-80, -3.75, east(-80) + 90),
  },
};
