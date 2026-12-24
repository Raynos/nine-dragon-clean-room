// D6, Hum Street: the spiral. Under the White Wards the street goes on down round the inside of the tower, 42 m of it, to the door of the bridge to Coffin Row. (The card of the whole is in ../hum-street.)
//
//   Shape      a level bay, five steps, a level bay; rooms open to it where the city left gaps. Across the hollow three floors hang, each in another direction, with stairs up to a higher bay and down to a lower one
//   Light      one line over all the fronts shows how it winds: lanterns of cloth, then cables with lamps, then three tubes of neon
//   Trades     tailors with humming machines, radio and wire people, benders of glass
//   Landmark   the dance floor in the middle of the tower, lit from under its glass
//   Trouble    copper thieves in the wire store, and a gang that wants the benders' yard
import type { Card } from '../../zone/city/district';
import { AT, BAYS, DANCE, FIRST, LAST, LOFT, ROOMS_AT, YARD, floorOf, mark, on, toCity } from './where';

const R = 28.2, low = AT.y + floorOf(LAST) - 1.1, top = AT.y + floorOf(FIRST) + 6, box = { min: { x: AT.x - R, y: low, z: AT.z - R }, max: { x: AT.x + R, y: top, z: AT.z + R } };
/** all that was painted on the bare city in a bay, over the steps: awnings, shutters, signs, rails; and in a room the beam that leant across it */
const bare = BAYS.flatMap((bay) => { const p = toCity(on(bay, 0, 0, 2)), q = toCity(on(bay, 0, 0, -3.3)), around = (c: typeof p, r: number, high: number) => ({ min: { x: c.x - r, y: c.y + .475, z: c.z - r }, max: { x: c.x + r, y: c.y + high, z: c.z + r } }); return [around(p, 3.15, 11), ...(ROOMS_AT[bay] ? [around(q, 1.6, 4.4)] : [])]; });
const way = (bay: number, x: number, z: number, turn: number, wide: number, to: string) => ({ at: mark(bay, x, z, turn, 0).at, facing: mark(bay, 0, 0, turn).facing, wide, high: 4, over: 4, to });
export const card: Card = {
  id: 'ring-foot', partOf: 'hum-street', number: 6, name: 'Hum Street', box, walk: [box], unpainted: bare,
  ways: [way(FIRST, 1.9, 2.2, 90, 4.8, 'ring-below'), way(LAST, -3.2, 2.2, -90, 4.8, 'ring-deep'), way(-122, 0, -6.4, 180, 4.2, 'hum-street'), way(-131, 0, -6.4, 180, 4.2, 'tower-bridge')],
  spots: {
    rise: mark(-114, -1.4, 2.6, 90), stop: mark(-108, -1.6, 2.7, -90), tailor: mark(-91, -.9, -1.6, 180), 'tailor-keeper': mark(-91, -.9, -3.65, 0), tea: mark(DANCE, 4.8, 9.6, 180), 'tea-keeper': mark(DANCE, 4.8, 7.72, 0), view: mark(LOFT, .2, 12.7, 0),
    store: mark(-118, .2, -1.8, 0), yard: mark(YARD, -.7, 10.8, 0), dance: mark(DANCE, 0, 14.4, 180), west: mark(-131, 0, -2.4, 180),
  },
  open: true, stops: { stop: 'The Spiral' },
};
