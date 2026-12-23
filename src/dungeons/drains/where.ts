// The Drains, a dungeon for level 12: measures of its first room, the main drain. Metres; y 0 is the walkways' floor; he comes down the hatch at z -4 and goes
// along +z. (The drains of a mission, with bad air and a shaft, are another place: src/drains.)
//
//   z -5 .. 3    under the hatch, dry
//   z 3 .. 37    the drain: a channel in the middle, a walkway on each side of it, and each walkway broken once, so that he has to cross
//   z 37 .. 41   the sluice's platform; the water comes out from under it, and goes away under the hatch's floor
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
/** does the water run there when it comes? He stands over it on the walkways, on the steps with one foot in it */
export const wet = (p: Vec): boolean => p.z > Z.drain && p.z < Z.sluice && Math.abs(p.x) < WALL && p.y < STEP + 0.12;
