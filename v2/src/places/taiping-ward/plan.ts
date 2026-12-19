// Taiping Ward by hand: every room, floor and way of it as numbers. The sheet (docs/v2/taiping-ward.svg), the
// grey (layout.ts) and the checks all read this. Metres; x east, z south, y up; the place it has in the city.
//
// One idea: everyone lives round Mr. Ho's pot. The Noodle Court is one tall room, and the other zones are its
// west side, one over another: the Cut Flats below it, Dentist Row a balcony street over it, the Laundry Deck
// on top. The Water Gate looks in from the south-east, the Light Shaft drops away behind the north end.
import type { Span } from '../build';

export interface Room { name: string; x: Span; z: Span; /** floor, and the underside of what is over it */ y: Span; does: string }
export const ROOMS = {
  court: { name: 'Noodle Court', x: [-88, -59], z: [60, 90], y: [194, 232], does: 'eat, talk, fight' },
  row: { name: 'Dentist Row', x: [-96, -88], z: [56, 104], y: [201, 213], does: 'teeth pulled in shop windows' },
  flats: { name: 'Cut Flats', x: [-96, -88], z: [56, 97], y: [187, 193], does: 'mahjong and dinner in open rooms' },
  deck: { name: 'Laundry Deck', x: [-110, -88], z: [56, 88], y: [218, 227], does: 'washing, children, birdcages' },
  gate: { name: 'Water Gate', x: [-46, -34], z: [91, 112], y: [211, 226], does: 'the way in; first look down' },
  gateStreet: { name: 'Gate street', x: [-88, -46], z: [96, 104], y: [201, 219], does: 'amber shops' },
  shaft: { name: 'Light Shaft', x: [-120, -86], z: [42, 56], y: [168, 240], does: 'climb, drop, look' },
  gallery: { name: 'Vein gallery', x: [-112, -76], z: [28, 42], y: [187, 193.5], does: 'tea, and the red pipes' },
  canyon: { name: 'Vein canyon', x: [-128, -70], z: [17, 28], y: [168, 240], does: 'the gap to Dragon Vein' },
} as const satisfies Record<string, Room>;

/** the joins with the neighbours: the middle of each threshold, how wide it is, and what it meets there */
export const JOINS = {
  'eighteen-steps': { at: [-40, 211, 112], wide: 10, way: 'south', meets: 'the foot of the great stair, at (-40, 211, 120)', sees: 'red lanterns going up' },
  'dragon-vein': { at: [-114, 187, 17], wide: 3, way: 'north', meets: 'Lantern Landing, at (-116, 187, 10)', sees: 'three red pipes' },
  'temple-street': { at: [-119, 168, 49], wide: 8, way: 'west', meets: 'the gold roofs, from below', sees: 'incense and gold light' },
} as const;

/** the ways between zones. `stair` and `ramp` are walked, the rest are the fast ways */
export const WAYS = [
  { from: 'gate', to: 'row', how: 'stair', wide: 8, path: [[-46, 211, 100], [-52, 208.5, 100], [-71, 206, 100], [-80.5, 201, 100], [-92, 201, 100]] },
  { from: 'row', to: 'court', how: 'stair', wide: 4.5, path: [[-90, 201, 93], [-87, 201, 93], [-74, 194, 93], [-71, 194, 88]] },
  { from: 'row', to: 'court', how: 'stair', wide: 3, path: [[-90, 201, 58.3], [-84, 201, 58.3], [-71, 194, 58.3], [-69, 194, 64]] },
  { from: 'court', to: 'flats', how: 'stair', wide: 4, path: [[-85.5, 194, 88], [-85.5, 187, 75], [-90, 187, 72]] },
  { from: 'flats', to: 'gallery', how: 'bridge', wide: 4, path: [[-92, 187, 57], [-92, 187, 41]] },
  { from: 'gallery', to: 'dragon-vein', how: 'bridge', wide: 3, path: [[-104, 187, 29], [-114, 187, 17]] },
  { from: 'gate', to: 'deck', how: 'ramp', wide: 3.5, path: [[-46, 211, 93], [-59, 211, 93], [-88, 218, 93], [-91, 218, 88]] },
  { from: 'flats', to: 'temple-street', how: 'stair', wide: 2.4, path: [[-97, 187, 54.8], [-113, 177.5, 54.8], [-113, 177.5, 52.2], [-97, 168, 52.2]] },
  { from: 'deck', to: 'court', how: 'bridge', wide: 2.5, path: [[-88, 218, 77], [-59, 218, 77]] },
  { from: 'court', to: 'row', how: 'hook', wide: 0, path: [[-84, 194, 70], [-88, 201, 70]] },
  { from: 'row', to: 'deck', how: 'hook', wide: 0, path: [[-90, 201, 72], [-86.5, 209, 72], [-88, 218, 72]] },
  { from: 'gate', to: 'court', how: 'glide', wide: 0, path: [[-59, 211, 92], [-70, 194, 78]] },
] as const;
/** rain comes in here and nowhere else */
export const SLIT = { x: [-76, -72], z: [70, 80] } as const;
/** Mr. Ho's counter, and the red shrine */
export const HEART = { counter: { x: [-78, -70], z: [71, 76] }, shrine: [-66, 194, 60.6] } as const;
