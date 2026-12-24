// The bell makers' round, in city metres: what its card, its plan and its people all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it: the card, and the gate in the cane fence of Kite Roofs (../kite-roofs). It stays shut until it is walked by keys (tools/walks/bell-round.mjs) */ export const STANDS: boolean = false;
/** the city's own ground, 16 m under the Cloud Gardens */ export const Y = 395;
/** the gate in Kite Roofs' cane fence */ export const GATE = { x: 205, z: -133, wide: 3 } as const;
type XZ = readonly [x: number, z: number];
/** the way, once round the gardens' pier: in at the gate, north, behind the houses, down the rim, over the bell's terrace and back along the south */
export const WAY: readonly XZ[] = [[205.6, -133], [210.6, -133], [211.2, -144], [211.4, -157], [213, -161], [222, -161], [229.6, -160.6], [231.6, -156], [241, -155.4], [248.7, -153.6], [248.7, -141], [243, -136.6], [240.6, -127], [239.2, -117.6], [232, -113.6], [220, -114.4], [210.8, -115.6], [212.4, -120.4], [212.5, -130.8], [210.6, -133]];
/** the great bell in its frame, on the terrace before the drop */ export const BELL = { x: 245.6, z: -127.6, turn: 90 } as const;
/** poles across the way with glass bells on them, west of the pier: z, and how many bells */ export const POLES: readonly (readonly [z: number, many: number])[] = [[-117.4, 7], [-120.4, 8], [-127.2, 7], [-131.8, 8], [-136.4, 8], [-140, 7]];
/** masts with bells all round, like trees: x, z, how high */ export const TREES: readonly (readonly [x: number, z: number, high: number])[] = [[238.4, -137, 4.6], [247.6, -120.6, 4.2], [239.6, -110.4, 4.8], [229, -154.2, 4], [220.4, -164.9, 4.4]];
/** the row in which one bell is cracked: its first and its last, and how high they hang */ export const ROW = { x0: 222.8, x1: 230.8, z: -109.4, y: 1.42 } as const;
/** the glass maker's furnace */ export const OVEN = { x: 236.4, z: -157.3 } as const;
/** benches: x, z, and the way one looks from them */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[241.2, -131.4, 70], [241.2, -123.8, 110], [212.9, -150, -90]];
