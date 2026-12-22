// The night market of mission 1: the upper market hall as the city is drawn (city 910b377b), its floor at 226 m. Numbers only; the stalls,
// the roofs that come down and the way up the stair are the fight's (src/kit/wreck-hall.ts). Zero is where he lies after the fall; metres,
// y up. North (-z) is open to the gorge, south (+z) to the light well; the stair to the square is behind the east wall.
import type { StreetPlan } from '../street/plan';

export const ROOM = { x0: -4.9, x1: 13.9, z0: -6.2, z1: 15, top: 23, /** lower edge of the beams */ beam: 21.2, /** how thick its west and east walls are */ wall: 1.2, door: { wide: 3.4, high: 4.6 } } as const;
/** its three pillars, 1.26 m square */
export const PILLARS = [[4.5, -5], [4.5, 5], [4.5, 15]] as const;
/** the light well in the south: open to the sky, and 15 m deep below this floor */
export const WELL = { z0: 15.6, z1: 34.4, low: -15 } as const;
/** the room behind the stair's doorway, and its flights from the bottom up, 18 steps each, 2.6 m wide */
export const STAIR = { x0: 15.3, x1: 24, half: 3.3, wide: 2.6, steps: 18, flights: [[[17.1, 0, -1.575], [21.43, 3, -1.575]], [[21.18, 3, 1.575], [16.85, 6, 1.575]], [[17.1, 6, -1.575], [21.43, 9, -1.575]], [[21.18, 9, 1.575], [16.85, 12, 1.575]]] } as const;
/** a table of the market: how wide and how deep. Those in the north row look south, the others north */
export const TABLE = { wide: 2.4, deep: .95 } as const;

const door = (id: string, at: number, to: string) => ({ id, at, y: 0, ...ROOM.door, open: true, to, through: true });
export const PLAN: StreetPlan = {
  id: 'm1.market', seed: 5, bare: true, way: [{ at: [11.4, 0, -.6], free: 4.2, over: 23 }, { at: [-2.5, 0, -.6], free: 4.2, over: 23 }],
  fronts: [
    { id: 'west', left: [-4.9, 14.4], right: [-4.9, -6.2], foot: [0, 0], top: 23, deep: 1.2, doors: [door('west.south', 4.4, 'west hall'), door('west.north', 14.4, 'west hall')] },
    { id: 'east', left: [13.9, -6.2], right: [13.9, 14.4], foot: [0, 0], top: 23, deep: 1.2, doors: [door('east.stair', 6.2, 'stair to the square'), door('east.south', 16.2, 'east hall')] },
    // (drawn up to x -3.6. Here it ends sooner, so that two can walk along the west wall under the striped roof)
    { id: 'block.west', left: [2.6, 6.9], right: [-2.1, 6.9], foot: [0, 0], top: 6.6, deep: 6.2, sells: ['fish'], doors: [] },
    { id: 'block.east', left: [12.6, 6.9], right: [6.4, 6.9], foot: [0, 0], top: 6.6, deep: 6.2, sells: ['cakes', 'noodles'], doors: [] },
  ],
};
