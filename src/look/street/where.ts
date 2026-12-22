// Where things stand on the terrace before the Red Door Theatre, in the city's metres. A file of its own, for the lists that need it load
// before the theatre does.

import type { StreetPlan } from './plan';

/** the plan of the terrace in the city (join helper's list of streets) */
export const TERRACE = '15.s90';
/** the theatre's wall: its left end, the way along it, the way out from it, how a thing is turned that faces the terrace (degrees), and the paving's height */
export const ALONG = { at: [160.05, 35.56], u: [.6795, .7337], out: [-.7337, .6795], turn: -47.19, foot: 192 } as const;
/** A place on the terrace: `s` metres along that wall from its left end, `q` out from it, `up` over the paving */
export const spot = (s: number, q: number, up = 0): [number, number, number] => [ALONG.at[0] + ALONG.u[0] * s + ALONG.out[0] * q, ALONG.foot + up, ALONG.at[1] + ALONG.u[1] * s + ALONG.out[1] * q];
/** the lane behind the neighbour's low house (15.s453): 30 m along its back wall, 2 m of it free */
export const LANE = '15.s453';
const LANE_WALL = { at: [168.66, 20.71], u: [-.5123, -.8588], out: [.8588, -.5123], foot: 192 } as const;
/** behind the houses there are kitchens and no shops, and what stands at the wall's foot is set by hand. Any other plan comes back as it is */
export const withLane = (plan: StreetPlan): StreetPlan => (plan.id === LANE ? { ...plan, fronts: plan.fronts.map((f) => (f.kind === undefined || f.kind === 'house' ? { ...f, ground: 'homes', tidy: true } : f)) } : plan);
/** how a thing is turned there that has its back to the wall */
export const LANE_TURN = 120.82;
/** A place in it: `s` metres along that wall from its end by the terrace, `q` out from it, `up` over the ground */
export const inLane = (s: number, q: number, up = 0): [number, number, number] => [LANE_WALL.at[0] + LANE_WALL.u[0] * s + LANE_WALL.out[0] * q, LANE_WALL.foot + up, LANE_WALL.at[1] + LANE_WALL.u[1] * s + LANE_WALL.out[1] * q];
/** the deck that breaks through in mission 6: is this place on it? (d.terrace.top2 of the city, 8.3 x 7.9 m) */
export const onDeck2 = (x: number, z: number): boolean => { const t = 132.062 * Math.PI / 180, dx = x - 168.062, dz = z - 54.307; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < 4.15 && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < 3.94; };
