// Dragon Gate Square (D1) as the street kit reads it: the fronts round the deck and the free way through it. City metres; the deck's floor is y 250.
// The walls are the city's own (groups 369 to 385 of its file, 22 December): a front lies 3 cm before the plain wall behind it.
//
//   north: the gate and the neck he comes in by      west and east: a row of six houses each      middle: the opening down to the market halls
//   south: the temple, and past the edge two houses of the next deck
import type { Trade } from '../../look/doors/fronts';
import type { Front, FrontDoor, StreetPlan } from '../../look/street/plan';

export const FLOOR = 250;
/** the deck, the opening in its middle and the hole of the stair down, as [x0, x1, z0, z1] */
export const DECK = [-30.2, 32.2, 82.8, 145.2] as const, WELL = [-9, 11, 104, 124] as const, STAIR = [13.53, 19.57, 85.63, 92.37] as const;
/** the houses on the deck: x0, x1, z0, z1 and the roof */
export const HOUSES: Readonly<Record<string, readonly [number, number, number, number, number]>> = {
  w1: [-27.8, -19.4, 84.7, 93.7, 256.6], w2: [-28.4, -18.8, 94.1, 103.1, 262.6], w3: [-28.4, -18.8, 104.5, 113.5, 268.6], w4: [-28.4, -18.8, 114.5, 123.5, 265.6], w5: [-28.4, -18.8, 124.5, 133.5, 271.6], w6: [-28.4, -18.8, 134.1, 143.1, 262.6],
  e1: [21.4, 29.8, 84.7, 93.7, 259.6], e2: [20.8, 30.4, 94.1, 103.1, 256.6], e3: [20.8, 30.4, 104.5, 113.5, 265.6], e4: [20.8, 30.4, 114.5, 123.5, 271.6], e5: [20.8, 30.4, 124.5, 133.5, 262.6], e6: [20.8, 30.4, 134.1, 143.1, 268.6],
  tea: [-17.9, -10.5, 91.1, 97.7, 259.6], corner: [12.7, 20.1, 95.1, 101.7, 262.6],
  // the row that closes the south (south.ts); the first is not the city's
  south0: [-29, -15.25, 151.6, 158, 259.4], south1: [-15.2, -6, 151.3, 160.3, 262.6], south2: [8, 17.2, 151.3, 160.3, 268.6],
};
/** the temple: its hall, its upper storey, its six pillars and how high its two roofs begin */
export const TEMPLE = { x: 1, z: 137, hall: [7.5, 4], upper: [5.7, 3.04], pillars: [[-7.7, 131.8], [1, 131.8], [9.7, 131.8], [-7.7, 142.2], [1, 142.2], [9.7, 142.2]], low: 255.2, floor: 256.4, high: 261.6 } as const;

/** The market keeps the city's kiosk footprints. The ninth moved from
 *  the way to the stair down. The sellers in people.ts count on this order. */
export const KIOSKS = [[-15, 106.5, -90], [-15, 113, -90], [-15, 120, -90], [17, 106, 90], [17, 113.4, 90], [17, 121, 90], [-6, 101.6, 180], [1.4, 101.4, 180], [17, 126, 90], [6.4, 88.6, -14]] as const;
/** where people fight in the morning, and where those he has beaten will wait for him */
export const RING = [-1.6, 94.6] as const;

const OUT = .03, y = FLOOR;
/** The tiled porch from the public door to a closed inner leaf.
 * The bay of the neighbouring tea counter is shallower to make room. */
const south = HOUSES.tea![3], middle = HOUSES.tea![0]+6.2, depth = 1.2;
export const PORCH = {
  min: { x:middle-.57, y:FLOOR, z:south+OUT-depth },
  max: { x:middle+.57, y:FLOOR+2.55, z:south },
};
const door = (id: string, at: number, open: boolean, wide = 1.2): FrontDoor => ({ id: `${id} door`, at, y: y + .05, wide, high: 2.5, open, to: open ? `dragon-gate ${id}` : undefined });
type Side = 'e' | 'w' | 'n' | 's';
/** the side of a house that looks east, west, north or south */
function side(id: string, looks: Side, o: Partial<Front> = {}): Front {
  const [x0, x1, z0, z1, top] = HOUSES[id]!, [left, right] = ({ e: [[x1 + OUT, z1], [x1 + OUT, z0]], w: [[x0 - OUT, z0], [x0 - OUT, z1]], s: [[x0, z1 + OUT], [x1, z1 + OUT]], n: [[x1, z0 - OUT], [x0, z0 - OUT]] } as const)[looks];
  return { id: `${id} ${looks}`, left, right, foot: [y, y], top, deep: looks === 'e' || looks === 'w' ? x1 - x0 : z1 - z0, doors: [], ...o };
}
const shops = (id: string, looks: Side, sells: readonly Trade[], ...doors: FrontDoor[]): Front => side(id, looks, { ground: 'shops', sells, doors, ...(id === 'tea' ? { corner: true as const } : {}) });
const rail = (id: string, left: readonly [number, number], right: readonly [number, number]): Front => ({ id, kind: 'rail', left, right, foot: [y, y], top: y, deep: 0, doors: [] });
const [wx0, wx1, wz0, wz1] = WELL, E = .1;

/** Black eyes (rooms-open.ts): the hole it stands open with, and the counters beside it: m along the front from its middle, and how wide their holes are */
export const WAY_IN = { wide: 3.74, high: 2.3 } as const;
export const COUNTERS = [{ off: -3.41, wide: 1.28, kind: 'herbs' }, { off: 3.41, wide: 1.28, kind: 'fish' }] as const;
/** holes in the front of e4: what is behind them is drawn there. The room's own is the first */
const holes = [{ off: 0, wide: WAY_IN.wide }, ...COUNTERS].map(({ off, wide }, i): FrontDoor => ({ id: i ? `e4 counter ${i}` : 'e4 door', at: 4.5 + off, y, wide, high: WAY_IN.high, open: false, through: true }));

export const PLAN: StreetPlan = {
  id: 'dragon-gate', seed: 138, bare: true,
  // in by the gate, past the tea house, and round the opening between its railing and the kiosks
  way: ([[-9.2, 83.6, 5], [-4, 90, 5], [-4, 97.4, 5], [-11.55, 100.4, 3.2], [-11.55, 126.8, 4], [13.6, 126.8, 4], [13.6, 105, 4]] as const).map(([x, z, free]) => ({ at: [x, y, z] as const, free })),
  fronts: [
    shops('w1', 'e', ['cakes'], door('w1', 7.6, false)), shops('w2', 'e', ['noodles', 'roast'], door('w2', 4.5, true)), { ...shops('w3', 'e', ['herbs', 'fruit'], door('w3', 1.3, false)), wakes: 4, grilles: true }, { ...shops('w4', 'e', ['tailor'], door('w4', 6.8, true, 2.4)), wakes: 4 }, shops('w5', 'e', ['tea', 'cakes'], door('w5', 7.8, false)), shops('w6', 'e', ['hardware'], door('w6', 1.4, true)),
    shops('e1', 'w', ['electric'], door('e1', 1.4, false)), shops('e2', 'w', ['tea', 'noodles'], door('e2', 7.7, true)), shops('e3', 'w', ['roast', 'fruit'], door('e3', 1.3, false)), shops('e4', 'w', ['herbs', 'fish'], ...holes), /* (nothing stands before the smith: he trades there) */ { ...shops('e5', 'w', ['smith'], door('e5', 2, true, 2.4)), tidy: true }, shops('e6', 'w', ['coats', 'cakes'], door('e6', 7.7, false)),
    // the tea house stands free: its shop looks at the square, its other sides are homes
    { ...shops('tea', 'e', ['tea'], door('tea e', 5.3, false)), shopDepth:.57 }, shops('tea', 's', ['cakes'], { ...door('tea', 6.2, true), recess:depth }), shops('tea', 'n', ['tea', 'noodles']), shops('corner', 's', ['noodles'], door('corner', 1.2, true)),
    rail('well w', [wx0 - E, wz0 - E], [wx0 - E, wz1 + E]), rail('well s', [wx0 - E, wz1 + E], [wx1 + E, wz1 + E]), rail('well e', [wx1 + E, wz1 + E], [wx1 + E, wz0 - E]), rail('well n', [7.85, wz0 - E], [wx0 - E, wz0 - E]),
    rail('north w', [-29.9, 83.1], [-12.9, 83.1]), rail('north e', [-5.1, 83.1], [31.9, 83.1]),
    shops('south0', 'n', ['tea', 'fruit'], door('south0', 6.6, true)), shops('south1', 'n', ['noodles'], door('south1', 1.3, false)), shops('south2', 'n', ['herbs', 'roast'], door('south2', 7.8, false)),
    { id: 'askew', left: [30.5, 148.27], right: [17.86, 155.57], foot: [y, y], top: 257.3, deep: 8, ground: 'shops', sells: ['hardware', 'cakes'], doors: [door('askew', 7.3, true)] },
  ],
};
/** The lookout over the gorge. x0, x1, z0, z1 and tread height. The city's narrower stones sit inside these,
 *  so a thumb held up from the opening square stays on the platform all the way to the car (boarding.ts). */
export const NECK = [
  [-11.85, -5.95, 81, 82.8, 249.8], [-11.7, -6.1, 78.8, 81, 249.6], [-11.55, -6.25, 76.9, 78.8, 249.4],
  [-11.45, -6.35, 75.1, 76.9, 249.2], [-11.35, -6.45, 74.02, 75.1, 249],
] as const;
/** what else of the houses is seen: a tower's kind of wall, without a ground floor. [house, side] */
export const PLAIN_SIDES: readonly (readonly [string, Side])[] = [['tea', 'w'], ['corner', 'n'], ['corner', 'w'], ['corner', 'e'], ['w1', 'n'], ['w1', 's'], ['e1', 'n'], ['e1', 's'], ['w6', 's'], ['e6', 's'], ['south0', 'w']];
export const wallOf = (id: string, looks: Side): Front => side(id, looks);
/** a hole in the paving? */
export const isHole = (x: number, z: number): boolean => [WELL, STAIR].some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
