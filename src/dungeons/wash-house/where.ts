// The wash house behind a street of shut homes: a tiled room with long dry basins, where men fight for money now. Metres; y 0 is the floor, he comes in at
// z 0 and looks along +z. The basins stand free: behind them, along the walls, stand those who bet. Two passages at the back are the men's.
import type { Vec } from '../../core/hook';
import type { ArenaAt } from '../../zone/open/arena';

export const ROOM = { half: 8, long: 15, high: 4.4 } as const, /** a basin: its inner and outer side, its ends, how high its edge is */ BASIN = { in: 5.95, out: 6.65, z: [3.6, 12.4], high: 0.78 } as const;
export const DRAIN = { z: 7.8, half: 0.6 } as const, /** the passages at the back: their middle, half their width, how high and how deep they are */ PASSAGE = { x: 4.4, half: 1, high: 2.6, deep: 3 } as const;
export const DOOR = { half: 0.8, high: 2.2 } as const, /** where the coins are counted */ TABLE = { x: 2.9, z: 1.3, high: 0.76 } as const;
export const v = (x: number, y: number, z: number): Vec => ({ x, y, z });
const mark = (x: number, z: number, facing: number): { at: Vec; facing: number } => ({ at: v(x, 0.05, z), facing });
export const SPOTS = { start: mark(0, 1.7, 0), door: mark(0, 0.75, Math.PI), table: mark(2.1, 2.6, 2.5) } as const;
const end = (side: number): Vec => v(side * PASSAGE.x, 0.05, ROOM.long + 1.5);
export const ARENA: ArenaAt = { id: 'lower', at: SPOTS.table.at, floor: { home: v(0, 0.05, 5), doors: [end(-1), end(1)] }, exits: [end(-1), end(1)] };
/** Lanterns on the basins' edges, x and z: `FIRST` stand there always, and after each wave two more are set down */
export const FIRST: readonly (readonly [number, number])[] = [[-1, 5.2], [1, 8.4], [-1, 11.2]].map(([side, z]) => [side! * (BASIN.in + 0.09), z!] as const);
export const BETS: readonly (readonly [number, number])[] = /* (first where he looks when he has the passages before him) */ [[1, 11.4], [-1, 9.7], [1, 10], [-1, 8], [1, 6.8], [-1, 12.1], [1, 12], [-1, 6.6], [1, 4.6], [-1, 4]].map(([side, z]) => [side! * (BASIN.in + 0.09), z!] as const);
