// D15, White Wards: over the white door the street goes on up to the tower's roofs. (The card of the whole is in ../white-wards.)
//
//   Shape      ten bays more of the ring; then the crown of the outer wall as a street of boards, once round the tower, higher by five steps at every bay, open to the whole city
//   Light      white and pale green where the clinic is; warm under the seven houses on stilts; dark where the linen hangs
//   Trades     a bath house of two pools, a clinic in the open air, dried herbs under the houses, the ward's linen in the wind
//   Landmark   the seven houses on stilts, seen from anywhere on the ring
//   Trouble    whoever sells the ward's sheets; and a crew at the boilers
//   Long view  from the outer rail over the city, all the way round
import type { Card } from '../../zone/city/district';
import { AT, FIRST, STILTS, TOP, floorOf, mark, on, roof, toCity } from './where';

const R = 33.6, low = AT.y + floorOf(FIRST) - .15, high = AT.y + floorOf(TOP) + 12, box = { min: { x: AT.x - R, y: low, z: AT.z - R }, max: { x: AT.x + R, y: high, z: AT.z + 32 } };
/** its floor from above: the street from bay 14 on whole, and beyond it the crown alone, for inside that lies the wards' own street, 11 m lower */
const ring = (from: number, to: number, z: number): (readonly [number, number])[] => { const out: [number, number][] = []; for (let b = from, d = (Math.sign(to - from) || 1) * .5; d > 0 ? b <= to : b >= to; b += d) { const p = toCity(on(b, 0, 0, z)); out.push([p.x, p.z]); } return out; };
export const card: Card = {
  id: 'ring-above', partOf: 'white-wards', number: 15, name: 'White Wards', box, walk: [box], floor: [ring(13.5, 13.5, 4.6)[0]!, /* (over the hollow to a step before its middle, which is the wards' own; the middle of this box lies .8 m north of that) */ ring(19, 19, 20.6)[0]!, ring(24.5, 24.5, 4.6)[0]!, ...ring(24.5, 37.5, -5.2), ...ring(37.5, 13.5, -14)],
  ways: [{ at: mark(FIRST, -3.2, 2.2, -90, 0).at, facing: mark(FIRST, 0, 0, -90).facing, wide: 4.8, high: 4, over: 4, to: 'white-wards' }],
  /* (the plate under each house on stilts reaches .4 m over the next bay, 1.66 m above its boards) */ unpainted: Object.keys(STILTS).map((b) => { const p = toCity(on(Number(b), 0, 4.25, -8)); return { min: { x: p.x - 1.2, y: p.y - .4, z: p.z - 1.2 }, max: { x: p.x + 1.2, y: p.y + .4, z: p.z + 1.2 } }; }),
  spots: {
    rise: mark(15, -1.6, 2.4, 90), bath: mark(17, -1, 1.6, 180), landing: mark(24, .4, 1.5, 180), clinic: roof(25, -1.2, -9.6, 0), trader: roof(30, 1.25, -8.1, 0), 'trader-keeper': roof(30, 1.1, -6.35, 180), noodles: roof(35, -1.1, -8.6, 0), 'noodles-keeper': roof(35, -1.1, -6.45, 180),
    board: roof(34, .9, -7.5, 0), camp: roof(37, -.8, -9.6, 180), boilers: roof(44, -.8, -9.8, 180), city: roof(36, -.6, -11.7, 180), top: roof(47, .6, -11.6, 180), /** on the sixth of the seven houses */ 'house-roof': mark(32, -1, -8, 180, 11.65),
  },
  open: true, stops: {},
};
