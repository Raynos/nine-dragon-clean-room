// The painters' yard, in city metres: what its card, its plan and its people all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it. It stays shut until it is walked by keys (tools/walks/painters-yard.mjs) */ export const STANDS: boolean = false;
/** the city's own ground, 128 m under Red Door's terrace */ export const Y = 64;
/** The stage against the west house: the middle of the house's wall, and which way it looks (degrees). Half its width, how deep and how high */ export const STAGE = { x: 75.86, z: 16.5, turn: 94, half: 3.9, deep: 3.6, high: .36 } as const;
/** `side` metres to the right on the stage as one sees it from the benches, `out` metres before the wall */
export const stage = (side: number, out: number): readonly [x: number, z: number] => { const t = STAGE.turn * Math.PI / 180; return [STAGE.x + side * Math.cos(t) + out * Math.sin(t), STAGE.z - side * Math.sin(t) + out * Math.cos(t)]; };
/** benches before it: x, z, and the way one looks from them */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[82.5, 14.6, -86], [82.5, 18.5, -86], [84.4, 16.5, -86], [84.4, 20.3, -86]];
/** the paper moon, hung from the viaduct over the yard */ export const MOON = { x: 83.7, y: Y + 7.3, z: 17.2, r: 1.3, deck: 75.25 } as const;
/** the palace on its cloth, over the way in from the north */ export const PALACE = { x: 87, z: 8.6, low: 3.3 } as const;
/** three painted boards that stand folded like a screen, and which way they look */ export const GROVE = { x: 96.2, z: 25.1, turn: -123 } as const;
