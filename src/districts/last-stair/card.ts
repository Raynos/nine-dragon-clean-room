// D23, Engine Row: the way up to it on foot, from the Hanging Village's topmost gallery. Over a bridge of planks, up the narrow iron stair to the rock at 400, past the end of a street that is shut, and up the
// public stair to the row's rail. (The ten lines are in ../engine-row.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import states from './states.json';
import { BRIDGE, GAP, HANGS, ROW, SHELF } from './where';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .1, z }, facing: degrees * Math.PI / 180 });
const GAP_AT = { x: (GAP.x0 + GAP.x1) / 2, y: SHELF, z: GAP.z };
export const card: Card = {
  id: 'last-stair', partOf: 'engine-row', number: 23, name: 'Engine Row',
  box: { min: { x: -225.25, y: BRIDGE.y - 1.5, z: -192.5 }, max: { x: -173.6, y: 453, z: -157.1 } },
  floor: [[-175.1, -157.1], [-173.6, -163.4], [-173.6, -172], [-182.4, -172], [-189.6, -166], [-196.5, -166], [-197.5, -177], [-206, -177], [-206, -192.5], [-225.25, -192.5], [-225.25, -172.6], [-213, -172.6], [-203, -161], [-196, -157.2], [-181.5, -157.2], [-181.5, -163], [-179.2, -163], [-176.8, -157.1]],
  walk: [{ min: { x: -182.5, y: BRIDGE.y - 1, z: -172.4 }, max: { x: -174, y: 403, z: -156 } }, { min: { x: -214.5, y: SHELF - 1, z: -188.8 }, max: { x: -181, y: SHELF + 5, z: -157 } }, { min: { x: -225.6, y: SHELF - 1, z: -189.2 }, max: { x: -207.5, y: 454, z: -172.8 } }],
  // both stairs with their homes, which are drawn here
  covers: stair,
  // the city's street kitchen on the rock, a board on air under a roof on air, right in the way
  gone: [{ min: { x: -204.2, y: 400.2, z: -166 }, max: { x: -197.8, y: 403, z: -160.8 } }],
  // (a hut beside the foot of the public stair, outside the fence: hidden with the stair, and still solid)
  unpainted: [{ min: { x: -209.5, y: 399.8, z: -191 }, max: { x: -205.8, y: 403.2, z: -189 } }],
  ways: [{ at: { x: HANGS.x, y: HANGS.y, z: HANGS.z }, facing: HANGS.facing + Math.PI, wide: HANGS.wide, high: 2.6, over: 2.4, to: 'hanging-village' }, { at: { x: ROW.x, y: ROW.y, z: ROW.z }, facing: ROW.facing, wide: ROW.wide, high: 2.6, over: 5, to: 'engine-row' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-193, SHELF, -161.5, 250), bridge: spot(-177.4, BRIDGE.y, -162.4, 200), shelf: spot(-204, SHELF, -168, 230), foot: spot(-211, SHELF, -180.5, 270), head: spot(-216.5, ROW.y, -185.4, 270) },
  // the board wall across the last street has a gap in it (shapes.ts)
  after: { mission: states.open, card: {} },
  joins: [{ at: GAP_AT, to: 'engine-row-last' }],
  open: true, /* (the dungeon's door is 10 m on, and nobody waits for him here) */ stops: { shelf: 'Under the Last Roof' },
};
