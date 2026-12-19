// Taiping Ward by hand: every room, floor and way of it as numbers. The sheet (docs/v2/taiping-ward.svg), the
// grey (layout.ts) and the checks all read this. Metres; x east, z south, y up; the place it has in the city.
//
// One idea: everyone lives round Mr. Ho's pot. The Noodle Court is one tall room, and the other zones are its
// west side, one over another: the Cut Flats below it, Dentist Row a balcony street over it, the Laundry Deck
// on top; over that, at 240, its roofs are a terrace in the sun. The court's south-east corner is open, so the Water Gate looks down at the pot past the steps. The
// Light Shaft drops away behind the north end, and Lantern Arcade crosses over it in the sky.
import type { P3, Span } from '../build';

export interface Room { name: string; x: Span; z: Span; /** floor, and the underside of what is over it */ y: Span; does: string }
export const ROOMS = {
  court: { name: 'Noodle Court', x: [-88, -59], z: [60, 90], y: [194, 222], does: 'eat, talk, fight' },
  row: { name: 'Dentist Row', x: [-96, -88], z: [56, 104], y: [201, 213], does: 'teeth pulled in shop windows' },
  flats: { name: 'Cut Flats', x: [-92.6, -83.6], z: [56, 101], y: [187, 193], does: 'mahjong and dinner in open rooms' },
  deck: { name: 'Laundry Deck', x: [-110, -88], z: [56, 88], y: [218, 227], does: 'washing, children, birdcages' },
  gate: { name: 'Water Gate', x: [-46, -34], z: [91, 112], y: [211, 226], does: 'the way in; first look down' },
  terrace: { name: 'Gate terrace', x: [-59, -47], z: [78, 90], y: [201, 222], does: 'cards and caged birds' },
  gateStreet: { name: 'Gate street', x: [-88, -46], z: [96, 104], y: [201, 214], does: 'amber shops' },
  shaft: { name: 'Light Shaft', x: [-120, -86], z: [42, 56], y: [168, 240], does: 'climb, drop, look' },
  gallery: { name: 'Vein gallery', x: [-112, -76], z: [28, 42], y: [187, 193.5], does: 'tea, and the red pipes' },
  roof: { name: 'Sun terrace', x: [-120, -56], z: [56, 112], y: [240, 262], does: 'beans, kites, tea in the sun' },
  canyon: { name: 'Vein canyon', x: [-128, -70], z: [17, 28], y: [168, 240], does: 'the gap to Dragon Vein' },
} as const satisfies Record<string, Room>;

/** the Cut Flats are one lane of 4.5 m with a bend: north of it under Dentist Row, south of it under the court's slot */
export const LANE = { north: { x: [-92.6, -88], z: [56, 81] }, south: { x: [-88, -83.6], z: [76.8, 101] }, stair: [77, 64.5] } as const;
/** the two holes in the court's floor along its west edge: the stair down, and light on the lane */
export const SLOT = { x: [-88, -83.4], stair: [64, 77], light: [79.5, 88] } as const;
/** the walk from the Gate along the south side of the court to the Deck: level, then one stair */
export const WALK = { z: [90, 93.3], level: [-46, -75], stair: [-75, -87] } as const;

/** the joins with the neighbours (frozen; docs/v2/city-plan.json): the middle of each threshold, how wide, what it meets */
export const JOINS = {
  'eighteen-steps': { at: [-40, 211, 112], wide: 10, way: 'south', foot: [-40, 211, 120], head: [-40, 252, 225], flights: 18, sees: 'red lanterns going up' },
  'dragon-vein': { at: [-114, 187, 17], wide: 3, way: 'north', landing: [-116, 187, 10], yard: [-125, 187, -20], dial: [-125, 205, -30], sees: 'three red pipes, then the Dial' },
  'temple-street': { at: [-119, 168, 49], wide: 8, way: 'west', sees: 'incense and gold light' },
  'lantern-arcade': { at: [-103, 262, 50], wide: 8, way: 'up', road: { x: [-148, -58], z: [46, 54] }, sees: 'the upper streets, from the bottom of the Shaft' },
} as const;

/** the ways between zones. `stair` and `bridge` are walked, the rest are the fast ways */
export const WAYS = [
  { from: 'gate', to: 'row', how: 'stair', wide: 8, path: [[-46, 211, 100], [-52, 208.5, 100], [-71, 206, 100], [-80.5, 201, 100], [-92, 201, 100]] },
  { from: 'row', to: 'court', how: 'stair', wide: 4.5, path: [[-90, 201, 93], [-87, 201, 93], [-74, 194, 93], [-72.6, 194, 88]] },
  { from: 'row', to: 'court', how: 'stair', wide: 3, path: [[-90, 201, 58.3], [-84, 201, 58.3], [-71, 194, 58.3], [-69, 194, 64]] },
  { from: 'court', to: 'flats', how: 'stair', wide: 4, path: [[-82, 194, 78.3], [-85.7, 194, 78.3], [-85.7, 187, 64.5], [-86, 187, 62.4], [-90.3, 187, 62.4]] },
  { from: 'flats', to: 'gallery', how: 'bridge', wide: 4, path: [[-85.8, 187, 98], [-85.8, 187, 79], [-90.3, 187, 79], [-91, 187, 58], [-91, 187, 41]] },
  { from: 'gallery', to: 'dragon-vein', how: 'bridge', wide: 3, path: [[-91, 187, 40], [-91, 187, 32.6], [-99, 187, 32.4], [-103.6, 187, 29], [-114, 187, 18], [-114, 187, 10], [-120, 187, -10]] },
  { from: 'gate', to: 'deck', how: 'bridge', wide: 4, path: [[-44, 211, 93], [-47, 211, 91.5], [-75, 211, 91.5], [-87, 218, 91.5], [-94.4, 218, 90.8], [-94.4, 218, 86.4], [-91.4, 218, 84], [-91, 218, 58.4]] },
  { from: 'gate', to: 'eighteen-steps', how: 'stair', wide: 10, path: [[-40, 211, 100], [-40, 211, 120], [-40, 213.3, 125.2], [-40, 222.6, 148.4], [-40, 224.6, 154.2]] },
  { from: 'flats', to: 'temple-street', how: 'stair', wide: 2.4, path: [[-91, 187, 56.8], [-93, 187, 54.7], [-97, 187, 54.7], [-113, 177.5, 54.7], [-115, 177.5, 54.7], [-115, 177.5, 52.1], [-113, 177.5, 52.1], [-97, 168, 52.1], [-95, 168, 49], [-119, 168, 49], [-130, 168, 49]] },
  { from: 'deck', to: 'court', how: 'bridge', wide: 2.5, path: [[-89.6, 218, 77], [-60.6, 218, 77]] },
  { from: 'row', to: 'terrace', how: 'bridge', wide: 2.2, path: [[-90, 201, 88.4], [-87, 201, 87.7], [-59, 201, 87.7], [-53, 201, 85]] },
  { from: 'terrace', to: 'row', how: 'bridge', wide: 1.8, path: [[-57.6, 201, 82.4], [-60.3, 201, 79], [-60.3, 205, 70.5], [-60.3, 205, 66.2], [-88.4, 205, 76.8], [-89, 205, 80]] },
  { from: 'deck', to: 'shaft', how: 'bridge', wide: 2.4, path: [[-91, 218, 58.4], [-95.8, 218, 58], [-95.8, 218, 43.4]] },
  { from: 'deck', to: 'sun terrace', how: 'stair', wide: 3, path: [[-94.4, 218, 90.8], [-100.2, 218, 91.6], [-111.2, 223.5, 91.6], [-111.2, 223.5, 95.2], [-100.1, 229, 95.2], [-100, 229, 91.6], [-111.2, 234.5, 91.6], [-111.2, 234.5, 95.2], [-100.1, 240, 95.2], [-100.4, 240, 103], [-101, 240, 109.6], [-90, 240, 109.6], [-60, 240, 109.6]] },
  { from: 'court', to: 'row', how: 'hook', wide: 0, path: [[-82, 194, 70], [-88, 201, 70]] },
  { from: 'row', to: 'deck', how: 'hook', wide: 0, path: [[-92, 201, 82], [-86.5, 208.5, 82], [-88, 218, 82]] },
  { from: 'gate', to: 'court', how: 'glide', wide: 0, path: [[-56, 211, 92], [-70, 194, 80]] },
] as const;
/** the stair from the Deck up to the Sun terrace: four flights in a well open to the Deck */
export const CLIMB = { x: [-109.6, -101.4], north: [90, 93.2], south: [93.6, 96.8], ends: [-112, -99], rise: 5.5 } as const;
/** Mr. Ho's counter, and the red shrine */
export const HEART = { counter: { x: [-78, -70], z: [71, 76] }, shrine: [-66, 194, 60.6] } as const;
/** holds for the hook: the lip of a floor (rails open there, over a low kerb), the way on to the floor, how far in one lands */
export const HOOKS: readonly (readonly [id: string, lip: P3, way: readonly [x: number, z: number], far: number])[] = [
  ['court-row', [-88, 201, 71.2], [-1, 0], 1.5], ['court-row-s', [-88, 201, 79], [-1, 0], 1.5], ['lane-court', [-83.4, 194, 84], [1, 0], 1.5], ['court-terrace', [-59, 201, 83.4], [1, 0], 1.5], ['court-strip', [-61.6, 201, 79.3], [1, 0], 1.3],
  ['terrace-walk', [-55.5, 211, 90], [0, 1], 1.5], ['slant-gallery', [-62, 218, 70], [1, 0], 1.4], ['row-hung', [-90.1, 205, 82.2], [1, 0], 0.9], ['bridge-hung-roof', [-84.2, 208.5, 84], [-1, 0], 1.6], ['roof-deck', [-87.8, 218, 81], [-1, 0], 1.6],
  ['shaft-landing', [-116, 177.5, 50.8], [0, 1], 1.4], ['shaft-a', [-105.8, 182, 46.4], [0, -1], 1.4], ['shaft-bridge', [-92.6, 187, 47.5], [1, 0], 1.3], ['shaft-b', [-106.9, 190, 45.2], [0, -1], 1.4], ['shaft-c', [-95.7, 200, 46], [0, -1], 1.4], ['shaft-d', [-106, 209, 45.6], [0, -1], 1.4],
  ['shaft-deck', [-97, 218, 48.3], [1, 0], 1.2], ['shaft-e', [-104, 229, 45.4], [0, -1], 1.4], ['shaft-roof', [-95.8, 232.1, 42], [0, -1], 1.7], ['ladder-a', [-89.2, 242, 41], [0, -1], 1.6], ['ladder-b', [-91, 252, 41], [0, -1], 1.6], ['ladder-c', [-93, 262, 41.9], [-1, 0], 1.4],
  ['deck-strip', [-104.5, 231.4, 70], [-1, 0], 1.6], ['deck-terrace', [-110, 240, 70], [-1, 0], 1.6],
  ['canyon-a', [-89, 178, 25], [0, 1], 1.4], ['canyon-b', [-105, 177, 25], [0, 1], 1.4], ['canyon-gallery', [-87.3, 187, 28.1], [0, 1], 1.5], ['canyon-gallery-w', [-99.7, 187, 28.1], [0, 1], 1.5], ['canyon-landing', [-116, 187, 19.4], [0, -1], 1.6], ['canyon-window', [-104, 190.8, 17], [0, -1], 1.6], ['yard-window', [-107, 190.8, 5], [0, 1], 1.6],
];
/** Every space a body or an eye may be in, wall to wall. Build.fill makes solid building of all the rest. */
export const AIR: readonly (readonly [x: Span, y: Span, z: Span])[] = [
  // open sky: over everything from 240, and lower over the court, its roofs, most of the Deck, the Shaft and the canyon
  [[-156, -30], [240, 274], [-38, 160]], [[-99, -46], [222.4, 274], [57, 107.4]], [[-56, -46], [222.4, 274], [107, 112]], [[-46, -30], [232.4, 274], [86, 112]], [[-59, -30], [222.4, 274], [-38, 87]], [[-104.5, -88], [218, 274], [56, 88]], [[-99, -88], [218, 274], [88, 94]], [[-104.5, -99], [227.2, 274], [88, 91]], [[-110, -104.5], [231.4, 274], [56, 91]], [[-112, -99], [218, 274], [90, 97]], [[-87, -58.4], [218.9, 274], [93.3, 104]], [[-120, -70], [232.4, 274], [28, 42]], [[-86, -59], [226, 274], [17, 57]],
  // the court, the Row's north stair, the open corner
  [[-88, -59], [194, 274], [60, 90]], [[-88, -70], [194, 205], [57, 61]], [[-59, -47], [201, 274], [78, 96]],
  // the walk, its landing, the main stair under it
  [[-88, -46], [205.5, 274], [90, 93.3]], [[-100, -87], [218, 274], [88, 93.3]], [[-88, -70.4], [194, 206.4], [90, 95.5]],
  // the Cut Flats: lane, bend, stair, rooms
  [[-99, -88], [187, 193.4], [56, 81]], [[-94.4, -77.4], [187, 193.4], [77, 101]], [[-88, -83.6], [187, 194.2], [60, 81]],
  // Dentist Row with its surgeries; the street, its shops, the Gate
  [[-101, -87.5], [201, 213], [56, 104]], [[-89, -71], [200.6, 215.5], [96, 104]], [[-71, -52.2], [206.2, 215.5], [96.8, 104]], [[-71, -52.4], [205, 211], [103, 107.4]], [[-71, -58.4], [205, 211], [94.9, 97]], [[-62, -46], [208, 274], [93.3, 104]], [[-46, -34], [211, 274], [90, 112]],
  [[-45, -35], [211, 274], [111, 155]],
  // the Deck under its roof, the Light Shaft, Temple Street's mouth
  [[-110, -88], [218, 227.2], [56, 88]], [[-120, -86], [168, 274], [42, 56]], [[-150, -119], [168, 180], [42, 56]],
  // the gallery, the canyon and the way out under the gallery
  [[-112, -76], [187, 193.6], [28, 42]], [[-128, -70], [168, 274], [17, 28]], [[-120, -112], [168, 172.6], [27, 43]],
  // Dragon Vein: the landing and the Gauge Yard
  [[-116.6, -111.4], [187, 190.4], [4, 18]], [[-136, -104], [187, 215.4], [-31, 5.2]], [[-111, -102.6], [190.8, 205.6], [4, 18]],
];
export const HULL = [[-156, -30], [160, 274], [-38, 160]] as const satisfies readonly Span[];
/** where there is something to do, for the player and for the people who live there; no 50 m of walking without one */
export const DOES: readonly (readonly [what: string, x: number, y: number, z: number])[] = [
  ['a fruit seller', -41.6, 211, 103], ['an umbrella mender', -60, 208, 102.4], ['shrine of the court', -66, 194, 63], ['noodles', -74, 194, 78.4], ['cards and birds', -56.8, 201, 83], ['six dentists', -94, 201, 75], ['mahjong in the open rooms', -87, 187, 94], ['the kitchen under the stair', -89, 187, 74],
  ['pigeons and washing', -93, 218, 72], ['the bench over the pot', -60.6, 218, 71], ['tea', -83, 187, 33.4], ['lantern watchers on the bridge', -95.8, 218, 47], ['incense', -112, 168, 48], ['gold paper and joss sticks', -140, 168, 45], ['the Dial', -120, 187, -8], ['the Arcade', -108, 262, 48],
  ['scrap and valve wheels', -86, 168, 25.4], ['beans under glass', -75, 218.55, 98], ['paper lanterns on the steps', -43.4, 213.28, 125], ['a herbalist', -90, 201, 102.4], ['a barber on the landing', -117.4, 177.5, 53.4], ['soup on the canyon floor', -118, 168, 24], ['kites', -104, 240, 100], ['rows of beans', -112, 240, 72], ['tea in the sun', -78, 240, 110.4],
];
/** where people are, by day: what they are at, and where. The grey puts a figure there; later it is somebody's place */
export const LIFE: readonly (readonly [does: string, x: number, y: number, z: number, how?: 'sits'])[] = [
  ['waits for a friend at the Gate', -38.6, 211, 94.6], ['leans on the rail to look for the pot', -54, 211, 93], ['carries rice up the steps', -55.4, 208.2, 101.6], ['mends umbrellas', -60.4, 207.4, 102.8], ['sweeps the doorstep', -68.4, 206.5, 97.2],
  ['waits with a toothache', -95.2, 201, 90.8, 'sits'], ['sells toothbrushes', -89.4, 201, 64.8], ['smokes at the rail over the court', -88.8, 201, 78.6], ['calls down to the cook', -60.2, 205, 69.4], ['carries soup across the slanting bridge', -74.6, 205, 71.4],
  ['cooks', -73.7, 194, 74.8], ['washes bowls', -76.6, 194, 73.2], ['burns a stick of incense', -66.4, 194, 62.4], ['plays at being the Courier', -70.4, 194, 82.6], ['plays at being a Visor', -71.8, 194, 84], ['sleeps on a crate in the sun', -60.6, 194, 72.4, 'sits'], ['shines shoes', -82.2, 194, 88.6, 'sits'],
  ['turns the cards', -56.4, 201, 81.5, 'sits'], ['whistles to the birds', -52, 201, 80.4], ['peels garlic', -87.3, 187, 79.6, 'sits'], ['carries a basin', -90.6, 187, 70], ['repairs a radio', -84.2, 187, 82.2, 'sits'], ['reads the paper at the end of the lane', -87.2, 187, 98.4, 'sits'],
  ['hangs out sheets', -92.6, 218, 67.9], ['feeds the pigeons', -94.2, 218, 76], ['waters the beans', -89.4, 218, 73], ['sits in the sun with a cat', -88.9, 218, 79.4, 'sits'], ['watches the lanterns from the bridge', -95.2, 218, 50.6],
  ['drinks tea', -81.6, 187, 33.6, 'sits'], ['sells tea', -83.2, 187, 36.2], ['watches the Dial', -100.4, 187, 29.6], ['prays at the mouth of Temple Street', -111, 168, 47.4], ['sells gold paper', -108, 168, 44.4], ['looks straight down from the Arcade', -103, 262, 47],
  ['flies a kite', -102.4, 240, 106], ['naps in a deck chair', -70, 240, 109, 'sits'], ['looks down at the pot from the roof', -82, 240, 108.4], ['picks beans', -114, 240, 78],
];
