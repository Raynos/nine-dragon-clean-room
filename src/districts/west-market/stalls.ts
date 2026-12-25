// Where the first street's stalls stand (data: the people behind and before them are placed by it as well, people.ts).
/** stalls with their backs to the railing, and those of the yard: s, q, wide, cloth; `y` stands in the yard, `f` faces the road there */
export const RAIL_STALLS = [[-33, 2.6, 'red', 'pots'], [-29.4, 2.4, 'teal', 'tea'], [-22.6, 2.7, 'rose', 'fruit'], [-19, 2.3, 'red', 'grain'], [-12.4, 2.7, 'teal', 'grain'], [9.2, 2.6, 'red', 'tea'], [12.8, 2.4, 'rose', 'fruit'], [19.6, 2.7, 'teal', 'rope'], [23.4, 2.4, 'red', 'grain'], [31, 2.7, 'rose', 'pots'], [34.8, 2.3, 'teal', 'fruit']] as const;
export const YARD_STALLS = [[-12, -6.2, 2.7, 'rose', 1, 'grain'], [-8.6, -6.2, 2.5, 'teal', 1, 'fruit'], [-12, -7.4, 2.6, 'red', 0, 'tea'], [-8.6, -7.5, 2.4, 'red', 0, 'pots'], [8.6, -6, 2.4, 'teal', 1, 'grain']] as const;
/** room for the seller between the railing and his table, m */
export const BEHIND = .65;
/** north of the market's gate: s, how wide, cloth, wares */
export const NORTH_STALLS = [[39.4, 2.6, 'teal', 'fruit'], /* (none across from Luk's yard: the lens of whoever goes in would stand in its cloth) */ [58, 2.5, 'red', 'tea'], [67.7, 2.7, 'rose', 'rope'], [75.5, 2.5, 'teal', 'grain'], [85.4, 2.6, 'red', 'pots'], [92.5, 2.4, 'rose', 'fruit']] as const;
/** the painted gate one walks through on the way north: half as far as its posts stand apart, and half as thick as one is */
export const NORTH_GATE = { s: 43.6, half: 1.54, post: .3 } as const;
/** Houses of ours on the shelf before the cliff, from south to north: from and to (s), how far out their fronts stand, how high, how deep */
export const HOUSES = [{ id: 'rope house', from: 56.5, to: 70, q: -9.3, top: 13.4, deep: 7.6 }, { id: 'tea lodging', from: 70.5, to: 80.4, q: -8.6, top: 9.6, deep: 7.6 }, { id: 'scale house', from: 80.9, to: 91, q: -9.1, top: 16.6, deep: 6.6 }, /* up to Kitchen Line's first house */ { id: 'basket house', from: 91.5, to: 99.3, q: -8.7, top: 10.6, deep: 6.6 }] as const;
