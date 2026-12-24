// D11, The Foundry, its last piece: the street's end, and the way on foot from there to the freight yard at the company's edge gate. (The card of the district, its ten lines, is in ../foundry.)
//
//   Shape      a street that stops at the abyss, a gallery round its corner house, a lane between low houses, a yard; and out of it twelve flights of iron stair, 40 m up.
//   Light      two hearths still burn at the street's end; after that one lamp at a time, and on the stair one on every second landing.
//   Landmark   the stair itself, with its number painted at every landing.
import type { Card } from '../../zone/city/district';
import { mark, spot } from '../foundry/where';
import type { V3 } from '../../look/parts/shape';
import homes from './covers.json';
import { GROUND, HEAD, LANDINGS, PIECE, beyond } from './where';

const flat = ([x, , z]: V3): readonly [number, number] => [x, z], at = (x: number, y: number, z: number, degrees: number) => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'yard-stair', partOf: 'foundry', number: 11, name: 'The Foundry',
  box: { min: { x: -169.6, y: GROUND - 1, z: 209 }, max: { x: -86, y: HEAD.y + 6, z: 249 } },
  // (the rolling street's box lies over its beginning)
  floor: [...[PIECE.from - .4, 152, 160].map((s) => flat(spot(s, 9))), flat(beyond(-9, .6, 0)), flat(beyond(2.8, 2.2, 0)), flat(beyond(18, 2.2, 0)), [-134, 242], [-169.6, 242], [-169.6, 219], [-153, 219], [-145, 230.4], [-129, 230.4], ...[158, 152, PIECE.from - .4].map((s) => flat(spot(s, -9)))],
  walk: [{ min: { x: -121, y: 64.4, z: 210 }, max: { x: -97, y: 74, z: 226 } }, { min: { x: -125.5, y: 64.4, z: 222 }, max: { x: -101, y: 74, z: 240 } }, { min: { x: -129.5, y: 64.4, z: 236 }, max: { x: -106, y: 74, z: 249 } }, { min: { x: -138.5, y: GROUND - .6, z: 230.6 }, max: { x: -128, y: 74, z: 243.5 } }, { min: { x: -156, y: GROUND - .6, z: 230.6 }, max: { x: -134, y: 74, z: 237 } }, { min: { x: -168.9, y: GROUND - .6, z: 219 }, max: { x: -153, y: HEAD.y + 5, z: 237 } }, { min: { x: -169.6, y: HEAD.y - .6, z: 228.8 }, max: { x: -160, y: HEAD.y + 5, z: 235 } }],
  ways: [{ ...mark(PIECE.from - .9, -4.2, 180), wide: 7.6, high: 5, over: 4, to: 'foundry-rolls' }, { at: { x: HEAD.x, y: HEAD.y, z: HEAD.z }, facing: HEAD.facing, wide: HEAD.wide, high: 2.4, over: 3, to: 'edge-gate-yard' }, /* west, to the foot of the porters' stair */ { at: { x: -168, y: GROUND, z: 221.4 }, facing: -90 * Math.PI / 180, wide: 3.8, high: 2.6, over: 3, to: 'foundry-stair' }],
  // the plain workshops of both rows, and the low houses
  covers: [{ min: { x: -135, y: 64.95, z: 209 }, max: { x: -111.5, y: 76, z: 242.5 } }, { min: { x: -113.5, y: 64.95, z: 217 }, max: { x: -91, y: 76, z: 250 } }, ...homes],
  // what the city has painted on the backs of the low houses, which nobody sees from here
  unpainted: [{ min: { x: -171, y: 63.9, z: 190 }, max: { x: -126, y: 100, z: 218.9 } }, { min: { x: -168.2, y: 63.9, z: 242 }, max: { x: -140, y: 100, z: 249 } }, { min: { x: -153.4, y: 63.9, z: 218 }, max: { x: -143, y: 100, z: 223.2 } }],
  spots: { /** where he gets up after he was beaten */ rise: mark(PIECE.from + 3, -3), end: mark(PIECE.to - 3, -2), gallery: { at: { x: beyond(10, .9, 0)[0], y: 65.08, z: beyond(10, .9, 0)[2] }, facing: -113 * Math.PI / 180 }, lane: at(-142, GROUND, 233.5, -90), yard: at(-158, GROUND, 230, -90), foot: at(-166.5, GROUND, 234, 180), half: at(-165.7, LANDINGS[5]!.y, 233.4, 90), head: at(-168.1, HEAD.y, 232, 180),
    // (behind the boxes in the yard's north-west corner, and beside the buffers at the street's end)
    'find 1': at(-163.1, GROUND, 220.6, 0), 'find 2': mark(PIECE.to - 1.6, -7.2) },
  open: true, stops: {},
};
