// W12 and W13: the two ways up out of the round hall under the main tower. The lift goes from its middle through the hole in the roof and the grating over the shaft, leans out over the empty tower and
// ends at the first street of The Well, 207 m higher. The winding stair stands round it, sixty metres of iron, and ends on the rim inside the tower's foot, where a gate leads out to Riverside.
// City metres; angles as in ../round-hall/where.ts, about the same middle.
import type { Vec } from '../../core/hook';
import type { Box } from '../../zone/city/district';
import { MID, RAD, Y as HALL, on } from '../round-hall/where';

/** One word opens them: the card, and the gap in the rail of The Well's street (../the-well/street.ts). They stay shut until they are walked by keys (tools/walks/tower-lift.mjs) */ export const STANDS: boolean = true;
export { MID, RAD, on }; export const LOW = HALL + .02, RIM = 64.14, STREET = 211.06;
/** which way the cage looks, below and above: there its door is */ export const LOOKS = -56;
export const out = (deg: number): readonly [x: number, z: number] => [Math.sin(deg * RAD), Math.cos(deg * RAD)];
const [tx, tz] = on(LOOKS, 26);
/** The cage's way, corner by corner: the middle of its floor. (By machine nothing solid of the city comes nearer to it than 1.9 m, but the two bars of the grating that are cut) */
export const FOOT: Vec = { x: -4.2, y: LOW, z: 7.1 }, KNEE: Vec = { x: -4.2, y: 105, z: 7.1 }, LEAN: Vec = { x: tx, y: 160, z: tz }, HEAD: Vec = { x: tx, y: STREET, z: tz };
/** half its width, its height, and how high over its floor the cable holds it; m/s with him in it, and empty */ export const CAGE = { half: 1.6, high: 2.7, cable: 3.5, pace: 9, empty: 20 } as const;
/** m from the cage's middle to its landings' gates */ export const GATE = 1.78;
/** the gangway above, from the gate to the street's edge: how far from the tower's middle, and half its width */ export const GANGWAY = { from: 27.7, to: 33.5, half: 1.55 } as const;
/** The stair: from where it begins (its angle grows smaller as he climbs) and where it ends; its inner and outer side; steps, each so high */
export const STAIR = { from: 515.6, to: -127, r0: 9.25, r1: 12.2, steps: 300 } as const;
export const RISE = (RIM - HALL) / STAIR.steps, TURN = (STAIR.from - STAIR.to) / STAIR.steps;
/** its height at that angle, counted on from `STAIR.to` */ export const heightAt = (deg: number): number => HALL + (STAIR.from - deg) / TURN * RISE;
/** the plate at its head: from there to there; the bridge from it to the rim, at that angle, and half its width */
export const PLATE = { a: -127, b: -143.5 } as const, BRIDGE = { deg: -135, from: 12, to: 14.9, half: 1.9 } as const;
/** the way over the rim to the gate, and the gate in the tower's wall: its angle; the wall from r to r, half as wide as the block that was there, and its top; the opening */
export const WAY = [{ deg: -135, r0: 14.4, r1: 29, half: 2 }, { deg: -140.6, r0: 25, r1: 52.5, half: 2.1 }] as const, WALL = { deg: -140.6, r0: 46.38, r1: 50.8, half: 5.04, top: 82 } as const, DOOR = { half: 2.1, high: 4.4 } as const;
export const GONE: readonly Box[] = [
  // the one block of the tower's wall in which the gate is: ours stands in its place
  { min: { x: -34.4, y: 63.9, z: -38.8 }, max: { x: -23.5, y: 82.1, z: -28.7 } },
  // a slab somebody left lying on the rim, across the way
  { min: { x: -23.7, y: 64.2, z: -31.2 }, max: { x: -11.4, y: 65, z: -19.4 } },
];
/** The grating over the shaft, bars 3.1 m apart: two of them cross where the cage goes through. They are rows of the drawing, not blocks, and can't be cut: both are taken out by their middles, and made.ts
 *  builds them again with an opening. Each bar: along x or z, where it lies across, from where to where; and the opening */
export const GRATE = { y: 99.5, high: .5, half: .175 } as const, HOLE = { x0: FOOT.x - 1.95, x1: FOOT.x + 1.95, z0: FOOT.z - 1.95, z1: FOOT.z + 1.95 } as const;
export const BARS = [{ along: 'x', at: 7.1, from: -12.06, to: 16.06 }, { along: 'z', at: -4.2, from: -9, to: 17 }] as const;
export const UNPAINTED: readonly Box[] = [{ min: { x: 1.8, y: 99.3, z: 6.9 }, max: { x: 2.2, y: 99.7, z: 7.3 } }, { min: { x: -4.4, y: 99.3, z: 3.8 }, max: { x: -4, y: 99.7, z: 4.2 } },
  // the city's stall that fills the gap between the two houses at the river bank: its table, its four posts, its awning and its sign
  { min: { x: -50.1, y: 64.5, z: -33 }, max: { x: -49.7, y: 64.8, z: -32.6 } }, { min: { x: -48.62, y: 65.5, z: -33.84 }, max: { x: -48.42, y: 65.75, z: -33.64 } }, { min: { x: -50.03, y: 65.5, z: -34.55 }, max: { x: -49.83, y: 65.75, z: -34.35 } }, { min: { x: -49.91, y: 65.5, z: -31.27 }, max: { x: -49.71, y: 65.75, z: -31.07 } }, { min: { x: -51.32, y: 65.5, z: -31.98 }, max: { x: -51.12, y: 65.75, z: -31.78 } }, { min: { x: -50.7, y: 67.2, z: -34.3 }, max: { x: -49.1, y: 67.3, z: -31.45 } }, { min: { x: -48.2, y: 69.3, z: -33.1 }, max: { x: -47.9, y: 69.5, z: -32.8 } },
];
/** Out of the gate and between two houses to the river bank: slabs on the bare ground, corner by corner [x, z], and two lamps beside them */
export const OUTSIDE = [[-31.7, -37], [-37, -36.2], [-41.4, -33.4], [-45.4, -32.9], [-51.4, -32.8]] as const, BESIDE = [[-36, -39], [-40.4, -31]] as const;
/** a corner of paving beside the gate, behind the wall's end */ export const NOOK = { deg: -144.6, r0: 42.6, r1: 46.3, half: 1.3 } as const;
