// The deck behind the sixth wind engine in plain numbers (drawn in six.ts; the fight on it: src/zone/open/fung.ts), and what that wheel does while somebody is at its brake.
/** the grating, from side to side; and what she stands in the middle of */
export const PLATE = { x0: -249.5, x1: -241.8, z0: -108.4, z1: -88.4 } as const, MIDDLE = { x: -245.6, z: -98.4 } as const, HALF = { x: 3.85, z: 10 } as const;
/** the brake's drum, half in the wall: its middle, its radius; and where one stands to heave at it */ export const DRUM6 = { x: -241.95, z: -97.4, r: 1.25 } as const, HEAVE = { x: -243.5, z: -97.4 } as const;
/** boxes of blade bolts in the south, one higher than the other: from the last one is over her head. Middle, half as wide and deep, top */
export const STEPS: readonly (readonly [x: number, z: number, hx: number, hz: number, top: number])[] = [[-245.9, -89.3, .7, .7, .95], [-244.5, -89.2, .72, .72, 1.9], [-243, -89.3, .8, .8, 2.85]];
/** How fast wheel six turns while somebody else says so (src/zone/open/fung.ts): blades a second. Null: as the others do */ export const SIX: { pace: number | null } = { pace: null };
