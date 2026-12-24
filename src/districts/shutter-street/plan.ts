// The street south of Dragon Gate Square: 90 m of shuttered stalls, from the passage under the gate house to the city's southern edge, open over the sea. The houses, the stalls
// and the paving are the city's own; here is what makes a place of it: a railing at the edge, lamps, the mast full of keys in the middle and the anchor by the sea (keys.ts), things left standing, and what holds him up on the one roof he can get to.
import type { Solid } from '../../core/place';
import type { StreetPlan } from '../../look/street/plan';

/** the paving; the stalls' fronts in the west and east; the back of the gate house (OVER in ../dragon-gate/south.ts, which a card can't ask: it asks all cards); where the paving ends, over the sea; the last house */
export const Y = 250.12, WEST = -5.8, EAST = 7.8, NORTH = 157, SOUTH = 249.2, LAST = 246.7, MID = 1;
/** nothing of the street is drawn anew */
export const PLAN: StreetPlan = { id: 'shutter-street', seed: 1977, bare: true, way: [NORTH, (NORTH + SOUTH) / 2, SOUTH].map((z) => ({ at: [MID, Y, z] as [number, number, number], free: 6 })), fronts: [] };
/** the roof over the western stalls: its floor, from z to z, and how far in (the upper storeys stand behind it) */
export const ROOF = { y: 260, z0: 180.2, z1: 199, x0: -8.35, x1: -5.75 } as const;
/** lamps on posts: x, z, and the way the arm points (degrees, 0 to +z) */
export const LAMPS: readonly (readonly [x: number, z: number, turn: number])[] = [[-5.25, 174.2, 90], [7.25, 182.6, -90], [-5.25, 202, 90], [7.25, 219.4, -90], [-5.25, 235.2, 90]];
/** paper lanterns over the way, from stall to stall */
export const LINES = [158.6, 194, 227] as const;

/** things out of the catalogues: name, x, z, turned by (degrees) */
export const LANES = [['kumquat-pot', -4.4, 158, 0], ['kumquat-pot', 6.4, 158, 0], ['bicycle', 7.1, 175, 88], ['freight-crate', 6.95, 190.6, 84], ['freight-crate', 6.9, 191.5, 97], ['baskets', 6.2, 190.9, 20], ['jar-crate', -5.1, 184.4, 88], ['tricycle', -4.75, 209.6, 86], ['freight-crate', 6.9, 209.2, 80], ['freight-crate', 6.95, 210.1, 95], ['baskets', 6.9, 216.8, 40], ['freight-crate', -5.1, 217.4, 84], ['bicycle', -5.15, 228.6, 92], ['altar', 7.35, 229.9, -90], ['jar-crate', 7, 238, 82]] as const;
/** the corn seller's stall: x, z, turned by, and how wide */ export const CORN = [-4.35, 171.6, 90, 2.2] as const;
/** benches at the edge: whoever has shut looks at the sea */ export const BENCHES = [[-2.6, 243.4, 180], [1, 243.4, 180], [4.6, 243.4, 180]] as const;

/** an unseen plane from the height `low` up; `turn`: the way the drop lies (degrees, 0 to +z, 90 to +x) */
const plane = (x: number, z: number, long: number, low: number, turn: number): Solid => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y: (low + Y + 40) / 2, z, hx: long / 2, hy: (Y + 40 - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: 1 }; };
/** Unseen, and for him alone (src/core/physics.ts, `edge`): behind the roofs on both sides lie streets that nobody has dressed, and past the last house the sea. From the awnings up, higher than he gets */
export const guards = (): Solid[] => { const z = (NORTH + LAST) / 2, long = LAST - NORTH; return [plane(ROOF.x0 - .05, z, long, Y + 6, -90), plane(10.45, z, long, Y + 6, 90), plane((ROOF.x0 + 10.4) / 2, SOUTH + .05, 10.4 - ROOF.x0 + .2, Y + 9, 0)]; };
