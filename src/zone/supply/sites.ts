// Work stops are separate from the map posts. A carrier steps up to a post with a load,
// hands it over there and goes back. Nobody walks the straight line between districts.
import type { Vec } from '../../core/hook';
type Point = readonly [x: number, y: number, z: number];
export const point = ([x, y, z]: Point): Vec => ({ x, y, z });
export const sites = {
  // The gap between the battered chair and the stair is for the night cook.
  kitchen: [-175, 250.1, 3.5], east: [181.5, 250.12, 12],
  sash: [184.5, 250, 10.5], walk: [177.5, 250.12, 8.5],
  well: [-25.5, 211, 30.5], stool: [68.5, 211, 2.5],
  // The long ropes hang off the east end of the beam. Hands stay on their own deck.
  scale: [-222, 250, 135], beam: [-202.5, 250, 185.5],
  shelf: [-201, 180.1, 187], stair: [-202.5, 180.1, 191], rope: [-199.5, 180.1, 184],
  door: [-86.5, 158.54, -87.5],
  copper: [72.5, 215, -155], ward: [12, 335, -125.5],
  branch: [7, 336, -122.5], relay: [16, 333.9, -131.5],
  shelter: [12, 226, 91.5], school: [34.5, 211.02, 7.5],
  stamp: [-58, 65, 116], anvil: [192.5, 103, 207],
  stores: [192.5, 103, 199], span: [-174, 333.45, -119],
  pattern: [219, 412, -131], sail: [-226, 450, -128.5],
  lee: [-228.5, 450, -127], runner: [-225.5, 450, -135],
  stitch: [172, 395, -154], bridge: [-41.5, 337.75, -61.5],
} as const satisfies Record<string, Point>;
export type Site = keyof typeof sites;
