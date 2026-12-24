// The pot line of the Foundry, in city metres: the crooked yard between the round tower and the raised workshops, where a small train takes the slag, still red, to the heap; and the lane behind the houses
// of the slag road, where what comes out of the pots stands until it is cold. The ground, the walls and the pillars are the city's own. (Every player loads the card, so nothing heavy here.)
type XZ = readonly [x: number, z: number];
/** a hair over the city's ground, which is 64 */ export const Y = 64.04;
/** the round tower: its middle, and how far out its wall stands */ export const TOWER = { x: -126, z: 122, wall: 34.85 } as const;
const RAD = Math.PI / 180;
/** a place round the tower: degrees from east (north is less, south is more), and m from its middle */ export const round = (deg: number, r: number): XZ => [TOWER.x + r * Math.cos(deg * RAD), TOWER.z + r * Math.sin(deg * RAD)];
/** the turn in degrees with which one looks away from the tower there */ export const outward = (deg: number): number => 90 - deg;
/** the rails: how far out, half as wide, from which angle to which */ export const RAILS = { r: 41, half: .36, from: -52, to: 54.5 } as const;
/** a car: half as wide and as long, its floor over the ground, m from middle to middle, how many; m/s */ export const CAR = { hx: .78, hz: 1.12, floor: .4, pitch: 2.6, many: 4, pace: 3.4 } as const;
/** half as long as the whole train */ export const HALF = (CAR.many - 1) / 2 * CAR.pitch + CAR.hz;
const PER = 180 / Math.PI / RAILS.r;
/** where the middle of the train stands at its two ends, degrees: a little before the buffers */ export const STOPS = [RAILS.from + (HALF + .5) * PER, RAILS.to - (HALF + .5) * PER] as const;
/** the chest on the last car, to climb on: its middle from the car's, half as wide and as long, its top over the car's floor */ export const CHEST = { z: -.72, hx: .5, hz: .36, high: .92 } as const;
/** where the last car stands when the train is at the heap, degrees; and beside it the sand box on legs, whose lid one reaches only from there: half as wide, its top over the ground */
export const LAST = STOPS[1] - (CAR.many - 1) / 2 * CAR.pitch * PER, SAND = { deg: LAST + CHEST.z * PER, r: 43.25, half: .62, top: 2.28 } as const;
/** cones of slag, as they fell out of the pot, along the tower: degrees, m from the middle, how large, how hot still (0 to 1) */
export const CONES: readonly (readonly [deg: number, r: number, size: number, hot: number])[] = [[-45, 37, 1, .2], [-41.4, 37.1, 1.1, .7], [-37.6, 36.9, .95, .35], [-27, 37, 1.08, .9], [-23.4, 36.9, 1, .15], [-19.8, 37.1, 1.12, .55], [19, 37, 1.1, .8], [22.8, 36.9, .96, .3], [26.4, 37.1, 1.04, .6]];
/** and in the lane, between the city's pillars, x, z: the coldest at its far end */
export const COLD: readonly (readonly [x: number, z: number, size: number, hot: number])[] = [[-136.1, 82, 1.04, 0], [-134.3, 82.3, .96, .05], [-129.6, 81.9, 1.1, .1], [-127.8, 82.2, 1, .2], [-123.1, 82.1, 1, .25], [-121.3, 81.8, 1.1, .4], [-116.6, 82, 1.06, .6], [-114.8, 82.3, .98, .9]];
/** the city's pillars in the lane */ export const PILLARS: readonly XZ[] = [-138.5, -132, -125.5, -119, -112.5].map((x) => [x, 82] as const);
/** half as wide as a cone of size 1 is at its foot, and how high */ export const CONE = { r: .78, high: 1.4 } as const;
/** baskets of fire along the rails: degrees, m from the middle; and in the lane: x, z */ export const FIRES: readonly XZ[] = [round(-47, 44.2), round(-31.6, 36.6), round(-13.5, 36.6), round(1, 43.6), round(14.6, 36.6), round(33, 43.4), round(50, 43.6), [-142.6, 83.6], [-125.5, 84.4], [-110, 83]];
/** the steps from the raised workshops down to the rails: the middle of the edge they lean on, the way they lead down, half as wide, how many and how deep each */ export const STEPS = { x: -94.45, z: 88, turn: -73, half: 1.1, many: 3, deep: .36, high: .25 } as const;
/** at the foot of the steps */ export const FOOT: XZ = [-96.4, 88.6];
/** along the rails, on the tower's side, to the heap; and through the lane behind the houses */
export const WAY: readonly XZ[] = [FOOT, round(-48, 43.4), ...[-42, -36, -30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 58].map((d) => round(d, 39.1))];
export const LANE: readonly XZ[] = [[-147.4, 80], [-139.4, 80], [-107, 79.9], [-101.4, 80.2], [-98.2, 82], [-97.7, 86.4], FOOT];
/** where the last car is now (train.ts moves it): quiet ground that goes along, so the crew lets whoever rides by */ export const RIDES = { x: round(LAST, RAILS.r)[0], y: Y, z: round(LAST, RAILS.r)[1] };
