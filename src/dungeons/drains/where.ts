// The Drains, a dungeon for level 12, in the rock behind Black Streets: its measures. Metres of its own; y 0 is the walkways' floor; he comes down the stair under the hatch and goes
// along +z. Where it lies in the city: src/districts/the-drains. (The drains of a mission, with bad air and a shaft, are another place: src/drains.)
//
//   z -13.6 .. -5  the stair down from the street
//   z -5 .. 3    under the hatch, dry
//   z 3 .. 37    the drain: a channel in the middle, a walkway on each side of it, and each walkway broken once, so that he has to cross
//   z 37 .. 41   the sluice's platform; the water comes out from under it, and goes away under the hatch's floor
//   then the cistern (z 45 .. 65), the overflow, where the water runs too (back along x 21.7), the chief's hall (x 12 .. 34, z 10 .. 34), and behind his gate a short way back to the stair's foot
import type { Vec } from '../../core/hook';

export const DEEP = -0.6, STEP = -0.3, HIGH = 5.2;
/** half the channel, half with its steps, and the walls */
export const CHANNEL = 2, STEPS = 2.55, WALL = 5;
export const Z = { back: -5, drain: 3, sluice: 37, end: 41 } as const;
/** where a walkway is broken off and lies in the channel: side -1 west, 1 east */
export const GAPS = [{ side: -1, z0: 13, z1: 18 }, { side: 1, z0: 25, z1: 30 }] as const;
/** a dry side mouth, low and without a lamp, that is only seen from down in the channel */
export const MOUTH = { x0: WALL, x1: 9, z0: 26.3, z1: 28.7, floor: STEP, ceil: 1.75 } as const;

export const v = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const mark = (x: number, z: number, facing: number, y = 0): { at: Vec; facing: number } => ({ at: v(x, y + 0.05, z), facing });
/** A channel that water is let down: it runs from `to` to `from` along -z of the lane's own metres. `half` the channel, `wall` how far the sheet reaches aside, `crest` m over its floor; `reds`: its warning lamps, x and z */
export interface Lane { from: number; to: number; half: number; wall: number; crest: number; reds: readonly (readonly [number, number])[] }
/** does the water run there when it comes? He stands over it on the walkways, on the steps with one foot in it */
export const wetIn = (l: Lane, p: Vec): boolean => p.z > l.from && p.z < l.to && Math.abs(p.x) < l.wall && p.y < STEP + 0.12 && p.y > DEEP - 1;
export const MAIN: Lane = { from: Z.drain, to: Z.sluice, half: CHANNEL, wall: WALL, crest: 1.6, reds: [[0, Z.end - 0.3], [1.5, Z.back + 0.3], ...[7, 15, 23, 31].flatMap((z) => [[-WALL + 0.16, z], [WALL - 0.16, z + 2]] as const)] };
export const wet = (p: Vec): boolean => wetIn(MAIN, p);

/** The stair from the street: so many steps, half as wide; its head is TOP over the walkways */
export const STAIR = { n: 32, rise: 0.25, run: 0.27, half: 0.9 } as const, TOP = STAIR.n * STAIR.rise, HEAD = Z.back - STAIR.n * STAIR.run;
/** a doorway in a wall: from, to, how high */ export interface Way { a: number; b: number; high: number }
export const OUT: Way = { a: 2.6, b: 4.4, high: 2.5 }, SHORT: Way = { a: -2.3, b: -0.5, high: 2.3 };
export interface Hall { x0: number; x1: number; z0: number; z1: number; floor: number; ceil: number }
/** the cistern: a walk all round, a basin with four pillars in the middle */
export const CISTERN: Hall = { x0: -6, x1: 16, z0: 45, z1: 65, floor: DEEP, ceil: 6.4 }, BASIN = { x0: -2.6, x1: 12.6, z0: 48.4, z1: 61.6 } as const, PILLARS = [[0.6, 51.6], [9.4, 51.6], [0.6, 58.4], [9.4, 58.4]] as const, EAST: Way = { a: 57, b: 60, high: 2.6 };
/** the overflow: he runs down its bed, and into a niche when the lamps turn red */
export const FLOW: Hall = { x0: 20, x1: 23.4, z0: 36, z1: 62, floor: DEEP, ceil: 3.6 }, NICHES = [{ side: -1, z0: 50.2, z1: 52.8 }, { side: 1, z0: 46, z1: 48.6 }, { side: -1, z0: 41.8, z1: 44.4 }] as const, NICHE = 1.5, SILL = 38;
/** the chief's hall: he stands at the wheel at its far end; four blocks and two platforms stay dry */
export const HALL: Hall = { x0: 12, x1: 34, z0: 10, z1: 34, floor: DEEP, ceil: 6.6 }, DRY = 0.2, BLOCKS = [[17, 27.4], [29, 27.4], [17, 18.6], [29, 18.6]] as const, BLOCK = 1.35, WHEEL = { x: 23, z: 10.4 } as const, HIS = { x0: 17.5, x1: 28.5, z1: 13.4 } as const, STEP_IN = { x0: 19.4, x1: 24, z0: 31.4 } as const, IN: Way = { a: 20.6, b: 22.8, high: 2.6 };
/** behind the gate in his hall's west wall: the crew's chest, and the short way back to the stair's foot */
export const GATE: Way = { a: 11.2, b: 13, high: 2.3 }, BACK = { x0: 7.6, x1: 9.4 } as const;
export const FLOWS: Lane = { from: SILL, to: FLOW.z1, half: 1.7, wall: 3.2, crest: 1.5, reds: [[0, 61.8], ...[57, 49.4, 41].flatMap((z) => [[-1.6, z], [1.6, z - 2.6]] as const)] };
export const HALLS: Lane = { from: -12, to: 12, half: 11, wall: 11, crest: 0.95, reds: [[-7, 11.8], [7, 11.8], [-10.8, 5], [10.8, 5], [-10.8, -5], [10.8, -5], [-5, -11.8], [5, -11.8]] };
