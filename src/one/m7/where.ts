// Where mission 7 is in the city: on the heap that lies before Red Door since mission 6 (src/districts/red-door/fallen.ts), on the terrace beside it, inside the heap, on the
// company's own lift on its real rails by the terrace's rail, at that lift's head, and down over three real roofs, home again. Each place in metres of its own (where.ts of mission 3).
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { onRoof, ROOF } from '../../districts/red-door/roof-homes';
import { ALONG, spot } from '../../look/street/where';
import { Doorway } from '../m3/where';

const PI = Math.PI, OUT = ALONG.turn * PI / 180, [HX, , HZ] = spot(11, -7.01);
/** The heap: x to the right along the wall that was, z out of it to the rail, y 0 the paving */
export const HEAP = new Doorway({ x: HX, y: ALONG.foot, z: HZ }, OUT);
/** The street in its line: x across the cleared way, z away from Mrs Fong along the rail to the north */
export const LINE = new Doorway(HEAP.to(35, 0, 17.3), OUT - PI / 2);
/** The door without a house: z out of it to whoever knocks, which is the same way as the line */
export const FRAMED = new Doorway(HEAP.to(38.7, 0, 15), OUT - PI / 2);
/** Inside the heap: a closed place in the free air under the terrace, with the kit's own numbers (src/kit/bouts/heap.ts) moved there and not turned */
export const DEEP = new Doorway({ x: 122, y: 168, z: 60 });
/** The lift as it stands on its rails (docs/research/v2-for-real/big/tools/city/companylift.py): +x the side of the rails, +z the gorge, y 0 the roof of the car at its foot */
const LIFT = { x: 161.1, y: 191, z: 63.2 } as const, LIFT_OUT = (132.8125 + 180) * PI / 180;
/** the car's roof, which goes up: whoever moves it writes `at.y` */
export const carAt = (up = 0): Doorway => new Doorway({ x: LIFT.x, y: LIFT.y + up, z: LIFT.z }, LIFT_OUT);
/** the same, standing still at its foot: for the decks and all else that stays */ export const RAILS = carAt();
/** The changing room by the lift's head: no floor of the city's is there, so it is a closed place too, in the free air beside the deck */
export const CHANGING = new Doorway({ x: 144, y: 405.5, z: 60 }, LIFT_OUT);

const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
/** the boards that lie level on the heap, and the way in right behind them */
export const BOARDS = { x: 9, z: 9.8, y: 5.35 } as const, IN = { x: 7.75, half: 1, z0: 8.75, z1: 6.75 } as const;
/** `foot`: at the treads. `slab`: where he takes hold. `mouth`: before the way in */
export const HEAP_MARKS: Readonly<Record<string, Mark>> = {
  start: mark(17.3, 0, 15.4, -PI / 2), foot: mark(13.5, 0, 16.9, PI), talk: mark(9.3, 5.35, 10.35, PI), fong: mark(10, 5.35, 9.35, 0.2), yun: mark(8.85, 5.35, 9.2, 0.2), slab: mark(6.3, 6, 8.3, PI / 2), mouth: mark(7.95, 5.35, 9.6, PI), out: mark(13.5, 0, 16.9, 0.4),
};
/** Mrs Fong with her book, and he before her */ export const BOOK = { x: -1.2, z: 19.1 } as const;
export const LINE_MARKS: Readonly<Record<string, Mark>> = { start: mark(0.3, 0, 21.9, PI + 0.5), before: mark(BOOK.x + 0.25, 0, BOOK.z + 1.4, PI), fei: mark(-2.9, 0, 16.6, 0.5) };
export const FRAMED_MARKS: Readonly<Record<string, Mark>> = { evening: mark(2.6, 0, 24, PI + 0.5), 'kang-door': mark(0, 0, 23.5, PI), table: mark(0, 0, 20.8, PI) };

/** The plank over the terrace's rail, in the heap's metres: up from the paving, level over the rail, and out over the gap to the car */
export const PLANK = { x: 13.3, half: 0.5, z0: 16.7, z1: 18.3, z2: 20.7, high: 1.3 } as const;
/** in the lift's metres, on the terrace before the plank */ export const LIFT_MARKS: Readonly<Record<string, Mark>> = { roof: mark(2.4, 0, 1, -PI / 2) };
export const PLANK_MARK: Mark = mark(PLANK.x, 0, 16.3, 0);

/** The hoist's deck, at the end of the lift's highest bridge (the lift's metres, but over the foot of its rails): from there he jumps. The city's deck ends 2 m before it */
export const HOIST = { x: 9.5, y: 204, z: -9, half: 1.8 } as const;
const vec = ([x, y, z]: readonly [number, number, number]): Vec => ({ x, y, z }), yard = onRoof(2.2, 0.2);
/** The three roofs, each a good deal lower than the one before (the city's metres): how far from its middle he still stands on it, and how high what stands on it may be. The last is
 *  the roof beside Red Door, where people live; its stair leads down to the terrace */
export const ROOFS: readonly (Vec & { r: number; over: number })[] = [
  { x: 224.5, y: 351.55, z: 21.5, r: 9.5, over: 3.5 }, { x: 193.5, y: 292.1, z: 1, r: 8.5, over: 3.5 }, { x: yard[0], y: ROOF.at[1], z: yard[2], r: 21, over: 7.5 },
];
/** the lamp of each, the one to steer for: a little to the side, or its pole is in every picture */
export const LAMPS: readonly Vec[] = [{ x: 227.6, y: 354.95, z: 24.2 }, { x: 190.4, y: 295.5, z: 3.6 }, vec(onRoof(-2.7, 2.5, 3.4))];
/** that stair's house, seen from its door: z out of it, over the roof's yard */
const door = onRoof(16.75, 3.6), before = onRoof(15.75, 3.6); export const HUT = new Doorway(vec(door), Math.atan2(before[0] - door[0], before[2] - door[2]));
export const HUT_FRONT: Vec = vec(onRoof(15.85, 3.6, 0.05));
