// The New Tower (D21), its foot: measures, in the city's metres. The street is y 250. Taken from the city's own pieces (files 910b377b and the
// upper city's drawing of 22 December, which agree): if the join moves the tower or its bridge, only this file changes.
//
//   the tower is a ring of 32 slices, 24 to 45 m from its middle, on walls 5 m high; slice n looks out at (n + 1/2) * 11.25 degrees, from the
//   east over the south. Slices 15 and 16 stand over the west gate, where the bridge from the square's side comes in.
import type { V3 } from '../../look/parts/shape';

export const Y = 250;
export const TOWER = { x: 120, z: 140, inner: 24, outer: 45, slices: 32 } as const;
/** the wall over the street's walls, and where the homes begin and end at their highest; 54 floors there */
export const SILL = [Y + 5, Y + 9.5] as const, TOP = Y + 215, FLOORS = 54, STOREY = (TOP - SILL[1]) / FLOORS;
/** the bridge's deck: x and z from, to */
export const BRIDGE = { x: [49.26, 74], z: [139.59, 147.59], deep: 5 } as const;
/** the turned slab between the bridge and the deck south of the square: its middle, how long and wide it is, and its turn in degrees */
export const LANDING = { at: [41.95, Y, 148.02] as V3, long: 17.1, wide: 8, turn: 31.2 } as const;
/** the walls beside the gate: what stands in the passage's way, z from the south wall's face to the north wall's, at the outer end and 21 m in */
export const GATE = { x: 76.1, z: [133.35, 146.65], high: 5, post: [94.5, 140, 2.4] } as const;

const RAD = Math.PI / 180;
/** where slice n's outer face stands on the street, and the turn that lets +z look out of it */
export const face = (n: number, off = 0): { at: V3; turn: number } => { const a = (n + .5) * 360 / TOWER.slices * RAD, r = TOWER.outer + off; return { at: [TOWER.x + Math.cos(a) * r, Y, TOWER.z + Math.sin(a) * r], turn: 90 - a / RAD }; };
/** how wide a slice's outer face is */
export const WIDE = 2 * TOWER.outer * Math.tan(Math.PI / TOWER.slices);
/** every slice, and those that nobody comes near: he sees them from Station Road, 90 m off, and walks under all the others (tower-walk, the two bridges) */
export const ALL = Array.from({ length: TOWER.slices }, (_, n) => n), AFAR = [23, 24, 25, 26, 27, 28] as const;
/** The tower is the same after half a turn round its middle: slice n becomes n + 16. So the east gate is the west one, turned */
export const HALF = TOWER.slices / 2;
/** how many floors slice n has: the tower's top steps down round the ring like a stair, highest in the north-west. Three floors to a length, 18 lengths at most */
export const floorsOf = (n: number): number => FLOORS - 3 * Math.round(4 * (.5 - .5 * Math.cos(2 * Math.PI * (n - 21) / TOWER.slices)) ** 1.5);

const slab = (u: number, v: number): readonly [number, number] => { const a = LANDING.turn * RAD; return [LANDING.at[0] + Math.cos(a) * u + Math.sin(a) * v, LANDING.at[2] - Math.sin(a) * u + Math.cos(a) * v]; };
/** Every railing, from one place (x, z) to the next: along the drop on both sides, from where the ground ends to the tower's wall. At the gate the platform is wider than the bridge */
export const RAILS: readonly (readonly (readonly [number, number])[])[] = [
  [slab(-8.4, -3.83), slab(8.5, -3.83), [49.26, 139.76], [74.15, 139.76], [74.7, 133], [75.95, 132.7]],
  [slab(-8.4, 3.83), slab(7.5, 3.83), [73.9, 147.42], [75.95, 147.42]],
];
/** The way out on to the ledge round the foot: x from, to, in the south railing's last run. Closed by a rail until the walk there is open */
export const OUT = { x: [73.95, 75.75], z: 147.42 } as const;
/** The gap in the south railing where nine steps go down into the sunken court (../sunken-court): x from, to, between two lamps */
export const COURT_GAP = [59.6, 62.4] as const;
/** The way out on to the letter walk round the north side (../letter-walk): there the north railing ends at `rail` (x, z) instead of at the tower's wall.
 *  In slice 16's own metres the terrace begins at x = `start`, and its own railing goes on from `out` metres before the wall */
export const NORTH = { rail: [74.37, 137], start: 1.49, out: .71 } as const;
/** the slices whose bays stand open to that walk: buns and tea, the room where letters are handed in, and paper and string */
export const LETTERS = [18, 22, 20] as const;
/** The city leaves a hole where the slanted slab meets the bridge: a triangle, up to 2 m wide. This plate closes it: x and z from, to */
export const PLATE = { x: [47.1, 49.4], z: [139.59, 143.8] } as const;
