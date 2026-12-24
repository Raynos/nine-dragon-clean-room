// Where the Foundry's workers live, in city metres: an open yard west of the round tower with the canteen, two lanes between low houses, and a quiet square before the gate to the slag. The houses and
// the ground under the paving are the city's own. (Every player loads the card, so nothing heavy here.)
import type { V3 } from '../../look/parts/shape';

type XZ = readonly [x: number, z: number];
/** a hair over the city's ground, which is 64 */ export const Y = 64.04;
/** the canteen's front, from its left to its right as one sees it from the yard, how deep and how high it is, and its counter: x, z, turn */
export const CANTEEN = { left: [-177.6, 140.2], right: [-177.6, 120.2], deep: 5.4, high: 5.2 } as const, COUNTER = [-176, 139.2, 90] as const;
/** the kitchen fire before it, in the open: a range of brick, from z to z, its back and its front */ export const RANGE = { x0: -176.6, x1: -175.4, z0: 121, z1: 126, high: .92 } as const;
/** the long tables: their middles, and half as long */ export const TABLES: readonly XZ[] = [[-172.6, 128.2], [-172.6, 132.4], [-172.6, 136.6], [-168.7, 126], [-168.7, 130.2], [-168.7, 134.4]], LONG = 1.5;
/** the wash house's tubs: their middles, half as wide and as deep, and how high */ export const TUBS = { x: -171.4, at: [107.4, 110.8, 114.2], wide: 1.25, deep: 1, high: .82 } as const;
/** washing high over the way, from wall to wall: x, z, x, z, and how high over the paving */
export const HIGH: readonly (readonly [ax: number, az: number, bx: number, bz: number, up: number])[] = [
  [-175.4, 115.9, -161.9, 121.6, 8], [-173.4, 147, -157.2, 139.6, 8.4], [-179.4, 155.6, -175, 160.1, 6.6], [-174.4, 156.2, -170.4, 160.7, 7.4], [-166, 154.4, -162, 160.1, 6.6], [-160.6, 155.1, -156.6, 160.8, 7.6],
  [-177.2, 167.2, -172.8, 172.4, 6.4], [-171.6, 167.9, -164.6, 172.1, 7.2], [-162.6, 166.6, -158.6, 172.8, 6.6], [-156.6, 167.4, -150.8, 167.9, 6.2],
];
/** the card table in the square, and how far from it one sits */ export const CARDS = { at: [-133.6, 163.6], sits: .92 } as const;
/** the gate to the slag in the wall at the square's east side: its middle, half as wide as its opening, and how far the wall runs */
export const GATE = { x: -126.4, z: 165, half: 2.4, z0: 157.8, z1: 172.6, high: 2.7 } as const;
/** iron pots of slag that still glow, where people warm their hands */ export const POTS: readonly V3[] = [[-128, Y, 161], [-128, Y, 169.4], [-165.6, Y, 157.9], [-153.2, Y, 166.2], [-173.8, Y, 109.1], [-173.8, Y, 112.5], [-182, Y, 156.6]];
/** the way through: from the slag road through the yard, down the first lane and over the square */
export const WAY: readonly XZ[] = [[-164, 105], [-164, 124], [-164.8, 142], [-170, 147], [-170, 156.4], [-160, 156.6], [-156, 157], [-143, 156.9], [-137.6, 158.6], [-130.4, 161.4], [-129.4, 165]];
/** what one walks on: brick in the yard and the square, slag in the lanes, and boards over it; from x to x, from z to z */
export const BRICKS = [[-183.4, -161.8, 104, 149.4], [-141.6, GATE.x, 157, 173.4]] as const, SLAG = [[-184, -141.6, 149.4, 173.4]] as const;
/** a walk of boards: its middle from end to end, and how wide */ export const BOARDS: readonly (readonly [ax: number, az: number, bx: number, bz: number, wide: number])[] = [[-181, 156, -170, 157.4, 1.7], [-170, 157.4, -141.6, 157, 1.7], [-180, 168.9, -163, 169.9, 1.7], [-163, 169.9, -141.6, 170.3, 1.7], [-166.2, 157.6, -166.2, 169.6, 1.5], [-170, 145, -170, 156.4, 1.7]];
/** the deck under the tables */ export const DECK = [-174.8, -166.6, 124.4, 138] as const;
/** boards: x, z, the way their first face looks (degrees), what the two faces say */
export const SIGNS: readonly (readonly [x: number, z: number, turn: number, first: string, second: string])[] = [[-167.8, 104.8, 180, 'Canteen and homes', 'Lift to Temple Street'], [-174.8, 145.4, 180, 'Homes', 'Canteen']];
