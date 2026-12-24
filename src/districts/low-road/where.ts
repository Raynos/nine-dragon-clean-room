// The low road's western half, in city metres: what its card, its plan and its people all need. (The card is loaded by every player at the start: nothing heavy here.)
/** the city's own ground, and our slabs 2 cm over it */ export const GROUND = 64, Y = GROUND + .02;
/** One word opens it: the card, and the gate in the river bank's fence (../river-bank/plan.ts). It stays shut until it is walked by keys (tools/walks/low-road.mjs) */ export const STANDS: boolean = false;
type XZ = readonly [x: number, z: number];
/** the gate in the bank's fence, from its northern to its southern post; and where the drowned market's ground begins, before the stair up to Red Door */
export const GATE: readonly [XZ, XZ] = [[-50.9, 49.1], [-50.26, 52.9]], BANK = { x: -41, z: 49.6, wide: 5 } as const, EAST = { x: 104, z: 50, wide: 12 } as const;
/** the way: round the foot of the main tower's wall, between the city's pillars, and round the last two of them */
export const WAY: readonly XZ[] = [[-41, 49], [-31, 49.4], [-22, 52.8], [-12, 57], [2, 59], [16, 58.6], [28, 56.4], [40, 54.6], [54, 54], [66, 54], [69.4, 58.4], [73, 60.6], [79, 59.6], [86, 57], [95.4, 56], [98.6, 50], [104, 48]];
/** the middle of the tower's wall and how far out it reaches */ export const TOWER = { x: 2, z: 4, r: 50.8 } as const;
/** a place at the tower's wall: by its angle (degrees, 0 to the south, 90 to the east), so far out from it */
export const atWall = (deg: number, out: number): XZ => { const a = deg * Math.PI / 180; return [TOWER.x + Math.sin(a) * (TOWER.r + out), TOWER.z + Math.cos(a) * (TOWER.r + out)]; };
/** the four stalls along that wall */ export const STALLS = [-15, -6.5, 2, 10.5] as const;
/** the racks from which one takes a light, and on which one hangs it back: one end, the other, and the side from which one takes (degrees) */
export const RACKS: readonly (readonly [XZ, XZ, number])[] = [[[-31.5, 52.4], [-31.5, 55.8], 90], [[93.5, 53.2], [93.5, 49.8], 90]];
/** where the wick men stand */ export const CAMP = { x: 21.6, z: 64 } as const;
/** the boards that say where it goes: x, z, the way their first face looks (degrees), what the two faces say */
export const SIGNS: readonly (readonly [x: number, z: number, turn: number, first: string, second: string])[] = [[-39.4, 51.6, -90, 'To Red Door', 'To Riverside'], [102.4, 54.6, -90, 'To Red Door', 'To Riverside']];
