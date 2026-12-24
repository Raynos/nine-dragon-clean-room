// D15, White Wards: the street goes on below the clinic, 70 m down round the inside of the tower. (The card of the whole is in ../white-wards.)
//
//   Shape      the wards' own street, three turns more of it: a level bay, five steps, a level bay. Rooms open to it where the city left gaps
//   Light      one line over all the fronts shows how it winds: a pipe of steam, below that a string of bulbs, below that two tubes of neon
//   Trades     one a turn. They wash what the wards have used; they dry and boil what the wards give out; they cut hair, and make it for whoever has lost his
//   Landmark   the hollow itself: from any rail one sees the turns over and under, and who is on them
//   Trouble    herb runners in the store of the second turn, a razor gang in that of the third
import type { Card } from '../../zone/city/district';
import { AT, BAYS, HEAD, LAST, ROOMS_AT, floorOf, mark, on, toCity } from './where';

const R = 28.2, low = AT.y + floorOf(LAST) - .9, top = 318.95, box = { min: { x: AT.x - R, y: low, z: AT.z - R }, max: { x: AT.x + R, y: top, z: AT.z + R } };
/** all that was painted on the bare city in a bay, over the steps: awnings, shutters, signs, rails; and in a room the beam that leant across it */
const bare = BAYS.flatMap((bay) => { const p = toCity(on(bay, 0, 0, 2)), q = toCity(on(bay, 0, 0, -3.3)), around = (c: typeof p, r: number, high: number) => ({ min: { x: c.x - r, y: c.y + .475, z: c.z - r }, max: { x: c.x + r, y: c.y + high, z: c.z + r } }); return [around(p, 3.15, 11), ...(ROOMS_AT[bay] ? [around(q, 1.6, 4.4)] : [])]; });
/** From above, all but the six bays under its last one: those are ../ring-foot's, whose box reaches 6 m up into this one. (Higher up nobody else is there, so it counts there too) */
const down = Array.from({ length: 35 }, (_, i): readonly [number, number] => { const p = toCity(on(LAST - .5 + i * .5, 0, 0, -7)); return [p.x, p.z]; });
export const card: Card = {
  id: 'ring-below', partOf: 'white-wards', number: 15, name: 'White Wards', box, walk: [box], unpainted: bare, floor: [[AT.x, AT.z], ...down],
  ways: [{ at: mark(HEAD + 1, -3.2, 2.2, 90, 0).at, facing: mark(HEAD, 0, 0, 90).facing, wide: 4.8, high: 4, over: 4, to: 'white-wards' }, { at: mark(LAST, -3.2, 2.2, -90, 0).at, facing: mark(LAST, 0, 0, -90).facing, wide: 4.8, high: 4, over: 4, to: 'ring-foot' }],
  spots: { rise: mark(-27, -2.4, 2.4, -90), wash: mark(-31, -1.2, 1.8, 180), herbs: mark(-49, -1.2, 1.8, 180), tea: mark(-55, -.9, -1.2, 180), 'tea-keeper': mark(-55, -.9, -2.9, 0), camp: mark(-54, -.6, -1.8, 0), hair: mark(-71, -.4, 1.4, 180), 'low-camp': mark(-78, -.6, -1.8, 0), view: mark(-58, -1.2, 3.9, 0), foot: mark(LAST, -1.5, 2.2, 90) },
  open: true, stops: {},
};
