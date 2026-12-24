// W8, the brass yard between Temple Street and the Foundry, 110 m up, and the lift at its end, in city metres: what its card, its plan, its lift and its people all need. Measured on the city: the ground,
// the row of houses and the sheds stand; between the lane before the houses and the yard the city has an open crack, 1.4 m wide and up to 12 m deep. (Every player loads the card: nothing heavy here.)
type XZ = readonly [x: number, z: number];
/** the city's floor here, and the one the lift goes down to */ export const Y = 110, LOW = 64.08;
/** the crack's two sides, from the north to the south: the lane's rim and the yard's */
export const CRACK: readonly (readonly [z: number, west: number, east: number])[] = [[46.6, -147.5, -147.3], [47.6, -147.7, -147.5], [50, -149.65, -148.11], [53, -152, -150.62], [56, -154.55, -153.1], [59, -156.95, -155.59], [62, -159.3, -157.9], [65, -161.6, -160.21], [68, -163.85, -162.47], [71, -166.1, -164.73], [74, -168.25, -166.89], [77, -170.4, -169.05], [80, -172.5, -171.11], [83, -174.5, -172.92], [86, -176.45, -175.08], [90, -178.9, -177.6]];
/** the middle of the lift's floor above and below, and half its width */ export const HEAD = { x: -174.8, y: Y + .04, z: 95.4 } as const, FOOT = { x: -174.8, y: LOW, z: 95.4 } as const;
export const CAGE = { half: 1.6, high: 2.7, cable: 3.5, pace: 3.4, empty: 7 } as const, /** m that its gate stands from its middle */ GATE = 1.78;
/** the boards from the yard's south rim out to the lift: from x to x, and where the rim is there */ export const SILL = { x0: -175.95, x1: -173.65, z1: 93.74, rim: [90.98, 92.45] } as const;
/** the yard's rims, each from its left to its right end as one sees it from the yard: what falls there falls 45 m */
export const RIMS: readonly (readonly [ax: number, az: number, bx: number, bz: number])[] = [
  [-147.3, 46.5, -148.05, 49.95], [-148.05, 49.95, -136.9, 58.35], [-136.9, 58.35, -139.76, 62], [-139.76, 62, -149.34, 74], [-149.34, 74, -158.12, 86], [-158.12, 86, -165.5, 97.45],
  /* (the gap is the lift's) */ [-165.5, 97.45, SILL.x1, SILL.rim[1]], [SILL.x0, SILL.rim[0], -177.7, 89.95], [-177.7, 89.95, -178.95, 89.95], [-178.95, 89.95, -182.05, 95.55],
];
/** the lane's middle, from Temple Street's gate to the lift */ export const WAY: readonly XZ[] = [[-150.6, 45.4], [-151, 49], [-154.6, 54], [-157, 58.4], [-159.6, 63], [-161.9, 66.5], [-168.6, 70.6], [-172, 75], [-175.6, 81], [-178.4, 86], [-177.2, 88.6], [-174.8, 90.4]];
/** where the handle men stand */ export const TAKERS = { x: -154.8, z: 77 } as const;
/** the boards that say where it goes: x, z, the way their first face looks (degrees), what the two faces say */
export const SIGNS: readonly (readonly [x: number, z: number, turn: number, first: string, second: string])[] = [[-153.4, 47.3, 146, 'To the Foundry', 'To Temple Street'], [-171.6, 89.4, 160, 'Lift to the Foundry', 'To Temple Street']];
