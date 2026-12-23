// Where the wreck happens (M1): the upper market hall as it was cut out of the drawn city (join, plan m1.wreck), with the place where he
// lies as its zero point. Two rows of stalls with an aisle of four metres between them, a pillar, and the stair behind a doorway in the
// east wall, which goes up in flights of eighteen steps, back and forth.
import type { Vec } from '../core/hook';
import { ranks, type StallAt, type WreckPlan } from './wreck';

/** his place in the hall's own numbers (m, y is the floor) */
export const LIES: Vec = { x: -3.5, y: 226, z: 89 };
const P = (x: number, z: number, y = 226): Vec => ({ x: x - LIES.x, y: y - LIES.y, z: z - LIES.z });
const NEAR = 85.5, OFF = 91.3, WALL = { west: -8.4, east: 10.4 };
const row = (name: string, z: number, xs: readonly number[]): StallAt[] => xs.map((x) => ({ id: `${name}${x}`, at: P(x, z), hx: 1.2, hz: 0.5 }));
/** a striped roof on that wall: 3.6 m along it, 2.6 m out, its pole at the corner that is nearer to him */
const roof = (id: string, wall: 'west' | 'east', z: number, side: 1 | -1) => { const s = wall === 'west' ? 1 : -1, x = WALL[wall]; return { id, at: P(x + s * 1.3, z), hx: 1.3, hz: 1.8, high: 2.9, pole: P(x + s * 2.5, z + side * 1.75, 228.3) }; };
export const HALL: WreckPlan = {
  lies: { at: P(LIES.x, LIES.z), facing: Math.PI / 2 },
  // (the three he came down on first)
  stalls: [...row('a', NEAR, [-3.81]), ...row('b', OFF, [-3.58, -0.53]), ...row('a', NEAR, [-6.95, -0.78, 2.87, 5.7, 8.57]), ...row('b', OFF, [-7.01, 5.83, 8.92])],
  roofs: [roof('west', 'west', 94, -1), roof('east', 'east', 94, -1)],
  // the first from the stair, which he looks at as he gets up, the second behind him from the north-west door, the last two together from the south-west one, by the passage beside the shops, and so under the western roof
  guards: [P(9.4, 88.6), P(-7.6, 89), P(-7.7, 98.6), P(-7, 99.4)], sergeant: P(9.4, 89),
  stair: { way: [P(11.1, 89), P(13.6, 87.6), P(17.93, 87.425, 229), P(17.8, 90.575, 229), P(13.4, 90.575, 232), P(13.4, 87.425, 232), P(17.93, 87.425, 235), P(17.8, 90.575, 235), P(13.4, 90.575, 238)], wide: 2.6 },
  // the pillar in the middle: he stands on the side of it that looks at the stair
  pillar: { at: P(2, 94), facing: Math.PI / 2 }, ground: { min: P(-8.4, 82.8, 225), max: P(10.4, 104, 229) },
};
/** how far the hall's zero lies from the zero of the place it is played in: his mark there says it. In the city that is `LIES`, in a place of its own 0 */
export const lay = (marks: Readonly<Record<string, { at: Vec }>>): Vec => { const at = marks.lies?.at, { x, z } = HALL.lies.at; return at ? { x: at.x - x, y: Math.round(at.y * 2) / 2, z: at.z - z } : { x: 0, y: 0, z: 0 }; };
/** the same plan so far away */
export function hallAt(by: Vec): WreckPlan {
  const p = ({ x, y, z }: Vec): Vec => ({ x: x + by.x, y: y + by.y, z: z + by.z }), { lies, stalls, roofs, guards, sergeant, stair, pillar, ground } = HALL;
  return { lies: { ...lies, at: p(lies.at) }, stalls: stalls.map((s) => ({ ...s, at: p(s.at) })), roofs: roofs.map((r) => ({ ...r, at: p(r.at), pole: p(r.pole) })), guards: guards.map(p), sergeant: p(sergeant), stair: { ...stair, way: stair.way.map(p) }, pillar: { ...pillar, at: p(pillar.at) }, ground: { min: p(ground.min), max: p(ground.max) } };
}
/** where the forty stand when the wreck is over, for whoever begins later */
export const stairPlaces = (): ReturnType<typeof ranks> => ranks(HALL.stair);
