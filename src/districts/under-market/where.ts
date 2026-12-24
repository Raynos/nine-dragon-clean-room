// Under the Night Market, in city metres: what its card, its plan, its people and its walk all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it. It stays shut until it is walked by keys (tools/walks/under-market.mjs) */ export const STANDS: boolean = false;
/** the city's own storey, 48 m under the market's floor; its ceiling hangs 17 m up */ export const Y = 178;
type XZ = readonly [x: number, z: number];
/** the light well in the middle, open down to the river's bank; the Dyers' Hall lies over it with its floor (its underside: `top`). Nothing of ours in it holds anybody who falls */ export const COURT = { x0: -9, x1: 11, z0: 104, z1: 124, top: 210.55 } as const;
/** the covered bridge from the ring street on the low bridge's stair */ export const BRIDGE = { x0: -4.45, x1: -.95, z0: 47, z1: 83 } as const;
/** the foot of the stair that comes down from the market past The Well */ export const STAIR = { x: 12.6, z: 89, top: 211 } as const;
/** the way: from the stair's foot over the landing, through the north-west cell and round the washing-up to the endless rope */
export const WAY: readonly XZ[] = [[12.6, 89], [10.6, 89.2], [6, 90.4], [-1, 90.4], [-7, 90], [-10.6, 90.1], [-16, 90.6], [-22, 91.6], [-22.8, 96], [-23.2, 101.6], [-23.2, 105.2], [-22.5, 109], [-22.5, 117.6], [-21, 122.3], [-16.4, 122.3], [-12.2, 121.4], [-11.4, 118.2]];
/** An endless rope: a loop from here up to a hatch in the planks over the well, with trays on it; from there it goes on to the market out of sight. `along`: the axis from the strand that goes up to the one that comes down, 2 m apart; `up`: what rides up, `down`: what comes back */
export interface Loop { readonly x: number; readonly z: number; readonly along: 'x' | 'z'; readonly up: 'clean' | 'greens'; readonly down: 'dirty' | 'empties' }
/* (the city's edge beams stand 1.5 m out into the well, at 193 to 195 and 208 to 210: the trays pass them) */ export const LOOPS: readonly Loop[] = [{ x: -6.85, z: 118.2, along: 'z', up: 'clean', down: 'dirty' }, { x: -2.2, z: 106.15, along: 'x', up: 'greens', down: 'empties' }];
/** its lower and its upper wheel, how thick these are, how fast it runs (m/s) and how far apart the trays hang */ export const ROPE = { low: Y + 1.35, high: 208.7, r: 1, pace: .75, every: 3.3 } as const;
/** the tin chute round the pillar: down its last turn into the first trough. `r`: its inner and outer edge */ export const CHUTE = { x: -19, z: 114, r: [2, 2.56], top: Y + 16.6, foot: Y + 1.12, turns: 3.5 } as const;
/** troughs: x, from z to z */ export const TROUGHS: readonly (readonly [x: number, z0: number, z1: number])[] = [[-19, 115.75, 121], [-15, 114.2, 120]];
/** the wall of bowls before the shut fronts in the west */ export const SHELF = { x: -24.12, z0: 107.2, z1: 121.4 } as const;
/** towers of steamers along a wall in the north-west cell: x, z, how many */ export const STEAMERS: readonly (readonly [x: number, z: number, many: number])[] = [[-16.5, 95.6, 11], [-15.8, 95.5, 14], [-15.1, 95.65, 8], [-14.3, 95.5, 13], [-13.6, 95.6, 15], [-12.9, 95.45, 9], [-12.2, 95.6, 12]];
/** benches: x, z, and the way one looks from them */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[4.3, 84.3, 0], [7.5, 84.3, 0], [9.5, 93.4, -90]];
