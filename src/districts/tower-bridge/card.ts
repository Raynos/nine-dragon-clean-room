// D6, Hum Street: the lamp bridge. From the lowest door of the spiral 57 m west over the gorge to the coffin makers' street. (The card of the whole is in ../hum-street.)
//
//   Shape      the city's own truss, 5 m wide: open at both ends, in the middle under a roof with windows
//   Light      paper lanterns on posts, one for each who went over and did not come back; the tower's glow behind, the makers' warm windows ahead
//   People     she who sells the lamps, he who fishes with a basket from 100 m up, they who only want to look
import type { Card } from '../../zone/city/district';
import { AT, floorOf, mark, on, toCity } from '../ring-foot/where';
import { BAY, FAR, NEAR, STALL } from './where';

const ends = [[-3.2, NEAR], [3.2, NEAR], [-3.2, FAR], [3.2, FAR]].map(([x, z]) => toCity(on(BAY, x!, 0, z!))), y = AT.y + floorOf(BAY);
const box = { min: { x: Math.min(...ends.map((p) => p.x)), y: y - 3, z: Math.min(...ends.map((p) => p.z)) }, max: { x: Math.max(...ends.map((p) => p.x)), y: y + 9, z: Math.max(...ends.map((p) => p.z)) } };
const way = (z: number, turn: number, to: string) => ({ at: mark(BAY, 0, z, turn, 0).at, facing: mark(BAY, 0, 0, turn).facing, wide: 4.8, high: 4, over: 5, to });
export const card: Card = {
  id: 'tower-bridge', partOf: 'hum-street', number: 6, name: 'Hum Street', open: true, box, walk: [box], ways: [way(NEAR, 0, 'ring-foot'), way(FAR, 180, 'coffin-wall')],
  spots: { rise: mark(BAY, 0, -12, 180), lamps: mark(BAY, -.5, (STALL.z0 + STALL.z1) / 2, 90), gorge: mark(BAY, -1.7, -52, -90), west: mark(BAY, 0, -61.5, 180) }, stops: {},
};
