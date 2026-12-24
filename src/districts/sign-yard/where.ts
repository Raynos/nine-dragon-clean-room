// The sign menders' yard, in city metres: what its card, its plan and its people all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it. It stays shut until it is walked by keys (tools/walks/sign-yard.mjs) */ export const STANDS: boolean = false;
/** the city's own ground, between the Drum and the bay */ export const Y = 64;
type XZ = readonly [x: number, z: number];
/** the way: from the market's strip under the sign over it, past the phoenix, and down the lane to the drop over the bay; and round the tower */
export const WAY: readonly XZ[] = [[176, 190.6], [176, 195], [174.8, 201], [174.6, 208], [176.4, 213.4], [181.2, 217.4], [181.4, 227], [181.4, 236], [181.4, 249]], ROUND: readonly XZ[] = [[181.2, 229.4], [175, 230.6], [166.8, 230.2], [166.2, 222], [166.3, 214.4], [170, 211.6], [174.6, 208]];
/** the phoenix on its scaffold: its middle, and which way it looks (degrees) */ export const PHOENIX = { x: 185, z: 204.4, turn: -90 } as const;
/** old signs that burn again: the word, x, z, the way they look, how high they stand over the ground, how big a letter is, colour, upright or not */
export const SIGNS: readonly (readonly [word: string, x: number, z: number, turn: number, up: number, size: number, colour: readonly [number, number, number], upright: boolean])[] = [
  ['麻雀館', 176, 193.4, 180, 3.5, 1.15, [1, .16, .4], false], ['旅館', 166.3, 203.4, 88, .3, 1.15, [.1, .9, .75], true], ['冰室', 166.2, 206.5, 84, .3, .95, [.5, .85, 1], true], ['燒臘', 166.1, 209.6, 92, .3, 1.1, [1, .5, .1], true],
  ['海鮮', 178.4, 220.4, 91, .3, 1, [.15, .7, 1], true], ['電器', 178.4, 224.4, 86, .3, .9, [1, .8, .2], true], ['藥房', 172.4, 227.9, 2, .3, 1, [.2, 1, .45], false], ['茶館', 171.6, 234.4, 176, .3, 1.05, [1, .3, .12], false],
];
/** street lamps of five kinds along the tin wall, some of them crooked: x, z, kind, lean (degrees) */ export const POSTS: readonly (readonly [x: number, z: number, kind: 0 | 1 | 2 | 3, lean: number])[] = [[184.7, 214.6, 1, 0], [184.9, 219.4, 0, 5], [184.6, 224, 2, -3], [184.9, 228.8, 3, 7], [184.7, 233.6, 1, -5], [184.8, 238.4, 0, 2], [184.6, 243, 2, 6]];
/** where the glass is bent */ export const BENCH = { x: 170.4, z: 198.6, turn: 74 } as const;
/** benches: x, z, and the way one looks from them */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[178, 202, 84], [178, 206.4, 96], [179.4, 245.6, 20]];
