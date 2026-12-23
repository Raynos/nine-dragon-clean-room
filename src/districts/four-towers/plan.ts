// The Four Towers (D19), its first street: measures, in the city's metres, taken from the city's own pieces (54ab8281). If a new city moves the towers or
// their road, only this file changes.
//
//   Tower Road runs from south to north along the gorge at y 330.1: the drop in the west, the towers' steps in the east. The rock under all of it lies at 330.
//   Each tower stands on a raft 0.6 m higher, three steps up. Between the first two is a gap of 3.7 m: the servants' lane, behind a garden wall with a small door.
import type { V3 } from '../../look/parts/shape';

export const Y = 330.1, ROCK = 330, RAFT = 330.6;
/** the ballroom tower: its middle, half its width, where its lobby ends and its glass begins; its ballroom's floor, its ceiling and how far the round floor reaches */
export const A = { x: 149.2, z: -123.8, half: 13, sill: 340, open: [368, 373.2], upper: 12, neck: 400, ball: 412, lid: 421.5, top: 422.9, r: 17.6 } as const;
/** the lobby's front stands here, and its back wall behind it */
export const LOBBY = { x: 138.3, back: 140.12 } as const;
/** the middles of the columns before it (z), and how wide each is with its stone */
export const COLUMNS = [-135.4, -127.6, -119.8, -112] as const, COLUMN = { x: 137.5, half: 1.05 } as const;
/** the steps before a tower: where each begins (x), and its top */
export const STEPS = [[134.5, 330.12], [134.9, 330.3], [135.3, 330.45], [135.7, 330.6]] as const;
export const STAIR = { from: -137.3, to: -110.3 } as const;

/** the railing over the drop: x at z, from north to south */
export const EDGE: readonly (readonly [x: number, z: number])[] = [[128.15, -153.2], [128.15, -117.6], [128.6, -113.4], [129.45, -107.8], [130.8, -101.6], [132.4, -96]];
/** the railing's x at that z */
export function edge(z: number): number { for (let i = 1; i < EDGE.length; i++) { const [a, b] = EDGE[i - 1]!, [c, d] = EDGE[i]!; if (z <= d) return a + (c - a) * Math.min(1, Math.max(0, (z - b) / (d - b))); } return EDGE.at(-1)![0]; }
/** what is dressed of the road so far: z from north to south */
export const ROAD = { from: -153.2, to: -109.6, east: 134.5 } as const;

/** the servants' lane: from the garden wall to the cliff, and its two side walls */
export const LANE = { x0: 136, x1: 162.4, z0: -140.98, z1: -137.32, high: 3.4 } as const;
/** the small door in the garden wall: the middle of its hole (z), how wide and how high; the wall's face */
export const DOOR = { x: 135.75, z: -139.2, wide: 1.06, high: 2.12 } as const;
/** the basin on the railing's side, right across from the house's door: the one still water of the street */
export const BASIN = { x0: 128.62, x1: 130.02, z0: -126.5, z1: -121.1, high: .52 } as const;
/** trees cut square, in boxes of stone: z along the railing */
export const TREES = [-149.4, -143.2, -136, -130.4, -117.2, -112.2] as const, TREE = { out: .98, half: .56 } as const;
/** benches between them: z of the middle */
export const BENCHES = [-133.2, -114.7, -146.3] as const;
/** a place on the road */
export const spot = (x: number, z: number, degrees: number, y = Y): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const at = (x: number, z: number, y = Y): V3 => [x, y, z];
