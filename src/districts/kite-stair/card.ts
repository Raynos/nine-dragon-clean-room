// D18, Kite Roofs: the public stair up the cliff to them, from behind the Four Towers' forecourt: twelve storeys, and what everybody uses who doesn't live in the towers. (The ten lines are in ../kite-roofs.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { STREETS } from './plan';
import { FOOT, HEAD, LOW, TOP } from './where';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'kite-stair', partOf: 'kite-roofs', number: 18, name: 'Kite Roofs',
  // (with the topmost street as far as its lip: the Kite Roofs' own box begins two metres behind that)
  box: { min: { x: FOOT.x + .3, y: LOW - 2, z: -113 }, max: { x: 174.5, y: TOP + 5, z: -97 } },
  // (the Four Towers' box lies over its lower storeys)
  floor: [[FOOT.x + .3, -97], [174.5, -97], [174.5, -113], [FOOT.x + .3, -113]],
  walk: [{ min: { x: FOOT.x - .2, y: LOW - 1, z: -112.4 }, max: { x: 174, y: LOW + 7, z: -98 } }, { min: { x: FOOT.x + .4, y: LOW + 6, z: -112.4 }, max: { x: 174, y: TOP + 6, z: -98 } }],
  // the stair with its homes, which are drawn here
  covers: stair,
  // (a thin sheet on the front of the homes on each street: the homes behind it are solid themselves)
  unpainted: [347.9, 364.1, 380.4].map((y) => ({ min: { x: 160.8, y: y - .2, z: -109.1 }, max: { x: 161.3, y: y + .2, z: -108.5 } })),
  ways: [{ at: { x: FOOT.x, y: FOOT.y, z: FOOT.z }, facing: FOOT.facing + Math.PI, wide: FOOT.wide, high: 2.6, over: 6, to: 'four-towers' }, { at: { x: HEAD.x, y: HEAD.y, z: HEAD.z }, facing: HEAD.facing + Math.PI, wide: HEAD.wide, high: 2.6, over: 3, to: 'kite-roofs' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(158.6, LOW, -104.6, 90), foot: spot(158.6, LOW, -107.5, 20), middle: spot(158.6, STREETS[1], -104.6, -90), head: spot(158.6, STREETS[2], -102, 160) },
  open: true, stops: {},
};
