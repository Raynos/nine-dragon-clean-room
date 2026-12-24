// The slag road (W8, its lower half), in city metres: from the foot of the brass lift along the houses to the Foundry's first street, 64 m up on the city's own ground. (Every player loads the card.)
type XZ = readonly [x: number, z: number];
/** the city's own ground */ export const Y = 64;
/** the gate of the lift (../temple-yard), and the back of the workshop one walks through into the Foundry's street (WEST in ../foundry/where.ts), a metre higher */ export const LIFT = { x: -173, z: 95.4 } as const, STREET = { x: -80.69, z: 98.38, turn: 107.8 } as const;
/** the way, felt with a body: past the lift, round the corner, along the houses, and up the four steps */
export const WAY: readonly XZ[] = [[-171.4, 95.4], [-166.6, 95.4], [-154, 95.2], [-149.4, 93.6], [-147.8, 90], [-147.8, 79], [-146, 76.9], [-128, 76.9], [-125.6, 76.4], [-101.6, 76.4], [-98.8, 75.8]];
/** the boards that say where it goes: x, z, the way their first face looks (degrees), what the two faces say */
export const SIGNS: readonly (readonly [x: number, z: number, turn: number, first: string, second: string])[] = [[-164.4, 92.4, -90, 'To the Foundry', 'Lift to Temple Street'], [-150.8, 84.4, 0, 'To the Foundry', 'Lift to Temple Street'], [-104, 73.6, -90, 'To the Foundry', 'Lift to Temple Street']];
/** and those a metre higher: behind the workshop with the passage, and before it in the Foundry's street */
export const UPPER: typeof SIGNS = [[-80.72, 101.22, -162.2, 'To the Foundry', 'Lift to Temple Street'], [-73.23, 98.87, 17.8, 'Lift to Temple Street', 'Lift to Temple Street']];
