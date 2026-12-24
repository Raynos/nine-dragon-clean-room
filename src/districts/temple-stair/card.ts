// D8, Coffin Row: over a stepped bridge from its southern end to the western public stair, and up that to the ledge at 180. (The ten lines are in ../coffin-row.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { HEAD, STANDS } from '../low-bridge/where';
import { DOWN, LOW, near, on, STREET, TOP, WEST, YARD } from './plan';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 }), [bx, , bz] = on(near(0) + .12, 0), [cx, , cz] = on(4.6, 0), [ex, , ez] = on(.4, 0);
export const card: Card = {
  id: 'temple-stair', partOf: 'coffin-row', number: 8, name: 'Coffin Row', open: true,
  box: { min: { x: -124.2, y: LOW - 3, z: -51.2 }, max: { x: -94.6, y: TOP + 8, z: -25 } },
  // (the ledge up to the back stair's gate: the medicine yard's box reaches over it)
  floor: [[-118.1, -41.2], [-118.1, -42], [-124.2, -42], [-119.5, -37.4], [-119.5, -25.1], [-94.7, -25.1], [-94.7, -41.2]],
  walk: [{ min: { x: -105, y: LOW - .6, z: -50.6 }, max: { x: -95, y: STREET + 4, z: -38 } }, { min: { x: -117.6, y: STREET - .6, z: -41 }, max: { x: -95, y: TOP + 6, z: -25.4 } }, { min: { x: -124, y: TOP - 1, z: -44.4 }, max: { x: -100, y: TOP + 6, z: -32 } }],
  // the stair with its homes, which are drawn here
  covers: stair,
  // a stall at the bank and two signs on the lower flight, which nobody sees any more: he would run into nothing
  unpainted: [[-83.31, 64.65, -39.14], [-88.19, 80.93, -26.94], [-88.19, 96.27, -26.94]].map(([x, y, z]) => ({ min: { x: x! - .3, y: y! - .3, z: z! - .3 }, max: { x: x! + .3, y: y! + .3, z: z! + .3 } })),
  ways: [
    { at: { x: bx, y: LOW, z: bz }, facing: Math.atan2(-.244, -.97), wide: 2.5, high: 2.8, over: 4, to: 'coffin-row' }, { at: { x: YARD.x, y: TOP, z: YARD.z }, facing: Math.PI, wide: YARD.wide, high: 2.8, over: 4, to: 'arch-foot' },
    { at: { x: WEST.at[0], y: TOP, z: WEST.at[2] }, facing: WEST.facing, wide: WEST.wide, high: 3, over: 4, to: 'coffin-stair' }, { at: { x: DOWN.at[0], y: STREET, z: DOWN.at[2] }, facing: DOWN.facing, wide: DOWN.wide, high: 3, to: 'temple-stair-low' },
    ...(STANDS ? [{ at: HEAD.at, facing: HEAD.facing + Math.PI, wide: HEAD.wide, high: HEAD.high, over: 4, to: 'low-bridge' }] : []),
  ],
  spots: { /** where he gets up after he was beaten */ rise: spot(-99.6, STREET, -34, 24), bridge: spot(cx, 160.4, cz, 24), foot: spot(ex, LOW, ez, 24), middle: spot(-104.4, 168.33, -31.4, 61), top: spot(-101, TOP, -32.5, -119), yard: spot(-114.6, TOP, -42.2, -60) },
  stops: {},
};
