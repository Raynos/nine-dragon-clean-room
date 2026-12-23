// The bank at the foot of the wall stair, 15 by 12 m, 64 m up: from the Drowned Market's lane one comes in here, and by the stair one goes up to Sparrow Town. Stair, landings and
// two lamps are drawn by the market (../drowned-market/climb.ts). Here: the ground, the walls that close it, the lampless lane's door, and the corner beside the stair where porters rest.
import type { Solid } from '../../core/place';
import type { Wall } from '../station-road/walls';

export const Y = 64, X0 = 188, X1 = 201.6, Z0 = 176, Z1 = 188.6;
/** the gate to the market's lane: its middle and width along z */ export const GATE = { z: 181, wide: 5, high: 3.2 } as const;
/** the lampless lane's door in the south: its middle and width along x */ export const LANE = { x: 190.94, wide: 4.85, high: 3.2, top: 5.8 } as const;
/** the stair's first landing: from there on it is Sparrow Town's */ export const UP = { x: 198.6, y: 67.3, z: 181.3, wide: 2.9 } as const;
/** brick walls: beside the gate, and the bank's northern end up to the stair's own wall */
export const WALLS: readonly Wall[] = [{ from: [X0, Z0], to: [X0, GATE.z - GATE.wide / 2] }, { from: [X0, GATE.z + GATE.wide / 2], to: [X0, Z1] }, { from: [X0, Z0 + .1], to: [193, Z0 + .1] }];
/** the backs of the houses behind the corner stand before the city's bare wall: their face */ export const BACKS = { z: 188.1, x0: 193.4 } as const;
/** the corner, between the stair's wall and those houses */ export const CORNER = { x0: 193.6, x1: X1, z0: 183.9, z1: BACKS.z } as const;

/** things: name, x, z, the way they look (degrees; 0 to the south, 90 to the east), how high they stand on something else */
export const GOODS = [['fish-crate', 200.9, 187.5, 0], ['fish-crate', 200.9, 187.5, 8, .28], ['fish-crate', 200.2, 187.6, -6], ['eel-trap', 200.9, 186.4, 80], ['eel-trap', 200.75, 186.05, 97], ['buckets', 199.3, 187.55, 20], ['buckets', 195.6, 184.45, 0], ['knee-lamp', 201, 185.2, -90]] as const;
export const HOUSE = [['altar', 194.7, 184.12, 0], ['freight-crate', 197.1, 187.45, 0], ['freight-crate', 198.05, 187.5, 4], ['baskets', 196.2, 187.5, 30], ['baskets', 200.2, 184.3, 100]] as const;
/** under the second flight, where loads wait for the morning */ export const NOOK = [['freight-crate', 196.4, 178.3, 90], ['freight-crate', 196.5, 179.2, 84], ['baskets', 195.3, 178, 10], ['baskets', 193.9, 178, 60]] as const;
export const NETS = [['wet-nets', 200.2, 185.1, 200]] as const;
/** those who rest sit on these two crates */ export const SEATS = [[197.1, 187.4], [198.05, 187.45]] as const, SEAT = .42;
export const LAMP = [197.6, 187.95] as const;
/** two more on a flex: in that nook, and over the edge of the first landing (x, y, z, and what they hang from) */ export const FLEX = [[194.9, Y, 178.7, 68.9], [198.3, UP.y, 180, 73.4]] as const;
/** a lamp on a wire from the wall by the gate to the stair's, before the lampless lane's door: whoever stands just inside it has a face */ export const WIRE = { from: [X0 + .1, Y + 3.3, 184.7], lamp: [190.9, Y + 3, 184.2], to: [193.15, Y + 3.7, 183.5] } as const;

const box = (tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** a floor of its own, a finger under the city's (that one has holes elsewhere on the bank), the houses' backs, and what closes the lane over its door */
export const solids = (): Solid[] => [box('floor', X0 - .2, X1 + .2, Y - 1.01, Y - .01, Z0, Z1 + .2), box('wall', BACKS.x0 - .1, X1 + .4, Y - .2, Y + 11, BACKS.z, Z1 + .2), box('wall', X0, BACKS.x0, Y + LANE.high, Y + LANE.top, Z1 - .2, Z1), box('wall', X1, X1 + .4, Y - .2, Y + 11, 183.4, Z1)];
