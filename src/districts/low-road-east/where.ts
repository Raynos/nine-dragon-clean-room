// The low road's eastern half, in city metres: what its card, its plan and its people all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it: the card, and the gate in the river bank's fence (../river-bank/plan.ts). It stays shut until it is walked by keys (tools/walks/low-road-east.mjs) */ export const STANDS: boolean = false;
/** the city's own ground, on which everything here stands */ export const Y = 64;
/** the gate in the river bank's fence, and where the drowned market's lane begins */ export const BANK = { x: -43.06, z: 87.8, wide: 3.6, facing: 99 } as const, LANE = { x: 104, z: 86, wide: 11 } as const;
type XZ = readonly [x: number, z: number];
/** the gate's two posts, in the line of that fence */ export const GATE: readonly [XZ, XZ] = [[-43.35, 86], [-42.77, 89.6]];
/** the way: between the two rows of pillars, out to the houses before the wall across them, along the houses, and past the last pillar to the drum */
export const WAY: readonly XZ[] = [[-42, 87.8], [-30, 89], [-6, 89], [12.6, 88.6], [14.4, 82], [20, 80.7], [40, 81.6], [56, 83.4], [70, 81], [80.6, 81], [84.4, 83.6], [91, 89.4], [104, 89.4]];
/** where the net men stand */ export const TOLL = { x: 56, z: 85.6 } as const;
/** the net over the yard: from the houses' roof to the next house, and how high its middle hangs */ export const NET = { x0: 51.6, x1: 61.2, z0: 78.7, z1: 92.2, y: 69.9, sag: 1.5 } as const;
/** the boards that say where it goes: x, z, the way their first face looks (degrees), what the two faces say */
export const SIGNS: readonly (readonly [x: number, z: number, turn: number, first: string, second: string])[] = [[-40.4, 85.2, -90, 'To the Drowned Market', 'To Riverside'], [102.2, 92.2, -90, 'To the Drowned Market', 'To Riverside'], [-31.6, 91.6, 0, 'To the Night Market', 'To the Night Market']];
