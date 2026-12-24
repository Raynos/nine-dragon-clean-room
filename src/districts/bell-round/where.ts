// The bell makers' round, in city metres: what its card, its plan and its people all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it: the card, and the gate in the cane fence of Kite Roofs (../kite-roofs). It stays shut until it is walked by keys (tools/walks/bell-round.mjs) */ export const STANDS: boolean = false;
/** the city's own ground, 16 m under the Cloud Gardens */ export const Y = 395;
/** the gate in Kite Roofs' cane fence */ export const GATE = { x: 205, z: -133, wide: 3 } as const;
type XZ = readonly [x: number, z: number];
/** the arch cut into the city's wall south of the gate: the lane of poles lies behind it, and ends between two houses that stand closer than a man is wide */ export const ARCH = { x0: 210.4, x1: 213.3, z0: -129.96, z1: -129.08, high: 3 } as const;
/** the yard wall in the north, which the card takes out and the plan lays again with an opening: its middle, its turn, and from where to where it is open along itself */ export const WALL = { x: 224.74, z: -164.93, turn: -86, half: 9.5, open: [1.7, 5.1] } as const;
/** the way, from the lane of poles to the south's end, round three sides of the gardens' pier: through the arch, past the gate, north, through the yard wall, down the rim and over the bell's terrace */
export const WAY: readonly XZ[] = [[210.4, -118], [212.3, -121], [212.2, -127], [211.9, -131.4], [209, -134.6], [208.8, -145], [210.5, -150.5], [210.6, -157.4], [213.5, -158.8], [218, -160.9], [226, -161.4], [230.6, -161.8], [231.6, -156.4], [241, -155.6], [248.6, -153.4], [247.6, -141], [243, -138], [240.5, -134], [239, -118.5], [234, -114.8], [230, -112.2], [220, -112.9]];
/** the great bell in its frame, on the terrace before the drop */ export const BELL = { x: 245.6, z: -127.6, turn: 90 } as const;
/** poles across the way with glass bells on them, west of the pier: z, and how many bells */ export const POLES: readonly (readonly [z: number, many: number])[] = [[-117.4, 7], [-120.4, 8], [-127.2, 7], [-131.8, 8], [-136.4, 8], [-140, 7]];
/** masts with bells all round, like trees: x, z, how high */ export const TREES: readonly (readonly [x: number, z: number, high: number])[] = [[238.4, -137, 4.6], [247.6, -120.6, 4.2], [239.6, -110.4, 4.8], [229, -154.2, 4], [220.4, -164.9, 4.4]];
/** the row in which one bell is cracked: its first and its last, and how high they hang */ export const ROW = { x0: 222.8, x1: 230.8, z: -109.4, y: 1.42 } as const;
/** the glass maker's furnace */ export const OVEN = { x: 236.4, z: -157.3 } as const;
/** benches: x, z, and the way one looks from them */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[241.2, -131.4, 70], [241.2, -123.8, 110], [212.9, -150, -90]];
