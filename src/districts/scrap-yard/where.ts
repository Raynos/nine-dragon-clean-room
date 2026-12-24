// The scrap yard in the court of the round tower beside the Foundry, in city metres: a hill of scrap with a way up it, a tram that nobody drove away again, a crane with a claw and a press. The tower, its
// ground and the stair that winds up inside it are the city's own. (Every player loads the card, so nothing heavy here.)
type XZ = readonly [x: number, z: number];
/** a hair over the court's slab, which is 64.2 */ export const Y = 64.23;
/** the ground of the yard: from x to x, from z to z (the slab), and the ring round it as far as the tower's piers */ export const SLAB = [-141, -111, 107, 137] as const, RING = { x: -126, z: 122, r: 26.5 } as const;
/** the hill: its middle, how wide the loose scrap lies, how high, and where one stands on top */ export const HILL = { x: -126, z: 121.5, r: 5.7, high: 9.4, top: 10, plate: 1.35 } as const;
/** The blocks that lead up round it: how many, half as wide, how much each is higher than the last, how far out the first and the last lie, and where the first is (degrees, 0 south) */
export const BLOCKS = { many: 11, half: 1.12, rise: .9, from: 6.7, to: 2.7, first: -62 } as const;
/** each block: its middle, its top over the yard, its turn (degrees). Each lies a block's width from the last */
export const steps = (): { x: number; z: number; top: number; turn: number }[] => { let a = BLOCKS.first; return Array.from({ length: BLOCKS.many }, (_, k) => { const r = BLOCKS.from + (BLOCKS.to - BLOCKS.from) * k / (BLOCKS.many - 1), q = a * Math.PI / 180, at = { x: HILL.x + Math.sin(q) * r, z: HILL.z + Math.cos(q) * r, top: BLOCKS.rise * (k + 1), turn: a }; a += 2.3 / r * 180 / Math.PI; return at; }); };
/** the tram the dealer lives in: middle, turn of its long side, half as wide and as long, how high */ export const TRAM = { x: -122.4, z: 107.6, turn: 84, wide: 1.2, long: 4.3, high: 2.9 } as const;
/** the crane's mast, how high its arm turns, and the two places its claw goes to: over the hill, and over the press */ export const CRANE = { x: -115.6, z: 113.8, high: 21, long: 13, half: .7 } as const;
/** the press: middle, half as wide, how high its frame is */ export const PRESS = { x: -113.6, z: 122.6, half: 1.5, high: 4.6 } as const;
/** pressed bales, waiting: middle, half as wide and as deep, top, turn */ export const BALES: readonly (readonly [x: number, z: number, hx: number, hz: number, top: number, turn: number])[] = [[-113.4, 126.4, .9, .8, .95, 4], [-113.6, 128.3, .85, .85, 1.9, -5], [-111.9, 127.4, .6, .8, .95, 10], [-141.2, 113.4, .9, .9, .95, 24], [-141.6, 111.4, .8, .8, .95, 8]];
/** sorted scrap: x, z, how wide, how high, of what */ export const HEAPS: readonly (readonly [x: number, z: number, r: number, high: number, of: 'copper' | 'iron' | 'tin'])[] = [[-118, 131.4, 1.9, 1.7, 'copper'], [-140.2, 129.6, 2, 1.6, 'tin'], [-141.4, 117.8, 1.7, 1.4, 'iron']];
/** drums with fire in them: x, z */ export const DRUMS: readonly XZ[] = [[-127.2, 110.4], [-134, 106.2], [-139.4, 123.4], [-130.6, 133.8], [-116.2, 135.4], [-115.8, 118.4], [-107.4, 141.8]];
/** huts for the dogs: x, z, turn */ export const HUTS: readonly (readonly [x: number, z: number, turn: number])[] = [[-142.8, 121.2, 90], [-142.9, 123.2, 84], [-142.6, 125.3, 98]];
/** the openings in the tower's foot, west to the homes and the slag road, east to the strip */ export const WEST = { x: -146.1, z: 95.8, turn: -143 } as const, EAST = { x: -105.9, z: 148.2, turn: 38 } as const;
/** the way through, west and east of the hill */ export const WAY: readonly XZ[] = [[-143.6, 99.6], [-139.4, 105.6], [-136.6, 114], [-136.4, 124], [-133, 131.2], [-124, 133.4], [-114.8, 133.4], [-111.6, 139.8], [-107.4, 146.2]], ROUND: readonly XZ[] = [[-139.4, 105.6], [-130, 112], [-118, 112.2], [-117, 116], [-116.7, 124], [-119.6, 127.9], [-121.8, 133.2]];
/** the city's stair: its foot, and where it comes out on the first gallery, 82 m up */ export const FOOT = { x: -112.5, z: 135.5 } as const, GALLERY = { y: 82, x: -148.4, z: 122 } as const;
