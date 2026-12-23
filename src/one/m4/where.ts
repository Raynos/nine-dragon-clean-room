// Where the fourth mission plays in the city, each place in metres of its own: the table on the roof beside the theatre, the ring of the Drowned Market and its stair, the
// flooded hall at its foot, the red door on the terrace; and two rooms behind that door which the city has no floor for, the theatre's house and the store behind its stage.
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { AT, BRIDGE, RING, round, toCity, TURN } from '../../districts/drowned-market/where';
import { onRoof, ROOF } from '../../districts/red-door/roof-homes';
import { Doorway, onTerrace } from '../m3/where';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = 0): Mark => ({ at: V(x, y + 0.05, z), facing });

// ---------------------------------------------------------------- the roof
/** In the yard of the four homes, 31 m over the terrace. The table's middle is at zero; +z goes north along the yard, and +x to the gorge */
export const TABLE = new Doorway((([x, y, z]) => ({ x, y, z }))(onRoof(0.4, 0.5, 0.03)), ROOF.turn * PI / 180 + PI / 2);
/** who sits where at it, how high the seat is, and which way it faces */
export const SEATS = { fong: { x: 0.2, z: 1.02, facing: PI, seat: 0.46 }, fei: { x: 1.55, z: 0.1, facing: -PI / 2, seat: 0.42 }, yun: { x: -1.55, z: -0.1, facing: PI / 2, seat: 0.42 } } as const;
/** the low wall before the gorge, at the yard's south end, and the boards that go up to its rail: where they begin, and end on it */
export const BOARDS = { x: 0.75, from: -7.7, to: -10.45, high: 1.12, half: 0.55 } as const;
export const ROOF_MARKS: Readonly<Record<string, Mark>> = { table: mark(0, 0, -1.4), start: mark(1.5, 0, -2.3), /** at the lit window of the first home */ lamp: mark(-2, 0, 7.1, -PI / 2), edge: { at: V(BOARDS.x, BOARDS.high + 0.05, BOARDS.to + 0.35), facing: PI } };

// ---------------------------------------------------------------- the way down
/** round the corner of the theatre's roof: first he flies out there, over the gorge */ export const OUT = { x: 152, y: 208, z: 47 } as const;
/** where the wind sets him down: on the bare end of a street that breaks off over the gorge, and on the bridge into the Drowned Market. City metres */
export const DOWN: readonly { readonly at: Vec; readonly r: number }[] = [{ at: V(184, 150.05, 107), r: 7 }, { at: toCity(...((([x, z]) => [x, BRIDGE.y, z]) (round(BRIDGE.deg, BRIDGE.r)) as [number, number, number])), r: 9 }];
/** he is on the bridge, or on the street at its other end */
export const onBridge = (p: Vec): boolean => p.y > 102 && p.y < 109.5 && p.x > 163 && p.x < 205 && p.z > 140.5 && p.z < 177;

// ---------------------------------------------------------------- the ring, and the hall
/** the flooded hall: its floor is 0, the noodle bar stands at -z. Its city metres are the district's own */
export const HALL_DOOR = new Doorway(AT, TURN * PI / 180);
/** half of the open floor, how far (m) from its middle a fight goes, and half of all the water */
export const HALL = { x: 11.2, z: 15, round: 10.6, water: 26, /** the noodle sign */ sign: V(-1.4, 3, -14.9) } as const;
/** the stair from the ring down to the hall, by its foot (drum.json): a flight of thirteen steps, a landing, and so on, seventeen times along the inside of the Drum. Its head is on the ring */
export const STAIR = { head: V(-5, RING.y, 24.6), gap: V(-4.5, RING.y, 22.3), foot: V(0.4, 0, -21.6), half: 1.25 } as const;
export const HALL_MARKS: Readonly<Record<string, Mark>> = { ward: mark(-7.4, RING.y, 26.4, 200 * PI / 180), foot: mark(STAIR.foot.x, 0, STAIR.foot.z, 0), mid: mark(0, 0, 9.4, PI), counter: mark(0, 0, -HALL.z + 3.4, PI), out: mark(4.4, 0, -14.6, PI) };

// ---------------------------------------------------------------- the red door
/** the ground there, by where one stands: its landing and steps are 3.2 m wide, and the terrace lies on both sides of them */
export const high = (x: number, z: number): number => (Math.abs(x) > 1.6 ? onTerrace(9) : onTerrace(z));
export const LOW = onTerrace(9);
export const DOOR = { mat: V(0, 0, 0.75), /** where he stands beside it */ stands: V(-1.18, 0, 0.7), /** the rail with the coats, on the terrace beside the steps */ rack: V(-4.2, LOW, 0.55), /** the screen, over the rail before the gorge */ screen: V(0.4, 3.4, 10.4), /** a grille in the theatre's side wall, over the rail that closes the gap beside it: whose middle this is. The wall looks along +x */ grille: V(6.77, LOW, -2.4) } as const;
export const DOOR_MARKS: Readonly<Record<string, Mark>> = {
  start: mark(0.6, LOW, 7, PI), steps: mark(0, 0, 1, PI), /** he looks at the door, across the mat: the lens stands over the terrace, clear of the wall and the coats */ beside: { at: V(DOOR.stands.x, 0.05, DOOR.stands.z), facing: 2.25 }, /** at that rail */ grille: mark(7.6, LOW, 2, PI + 0.15),
};
/** Both rooms behind it stand in free air over the gorge, where nothing of the city is, and neither while the other does (tests/one/the-show.test.ts asks the city's own plan) */
export const HOUSE_DOOR = new Doorway(V(116, 238, 53)), STORE_DOOR = new Doorway(V(116, 238, 35));
