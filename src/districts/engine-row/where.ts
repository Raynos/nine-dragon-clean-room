// Engine Row in the city's own metres: the highest shelf of the west cliff, flat rock 24 m deep under the wind engines. North is -z, the gorge is +x.
import { LIP_GAP, STANDS as SKY } from '../sky-cable/gap';
import { rails as winds } from './wind-gap';

export type V3 = [number, number, number];
export type V2 = readonly [x: number, z: number];

/** the row's boards, a finger over the rock, and the rock beside them (at 7 cm his soles were gone) */
export const ROAD = 450.01, SHELF = 450;
/** The wind engines from north to south, as the city has them: the middle between their four feet, and their turn in degrees. `n` is the number painted
 *  on the tail, the story's (docs/research/v2-for-real/story-v2/FOUNDATIONS.md): 1 and 10 have stopped, 8 is still missing in the city */
export interface Engine { id: string; n: string; x: number; z: number; turn: number; stands?: true }
export const ENGINES: readonly Engine[] = [
  { id: 'one', n: '1', x: -234.7, z: -209.2, turn: 28, stands: true }, { id: 'ten', n: '10', x: -233.8, z: -198.3, turn: 28, stands: true }, { id: 'three', n: '3', x: -234.7, z: -178, turn: 28 },
  { id: 'five', n: '5', x: -231.3, z: -113.4, turn: 20 }, { id: 'six', n: '6', x: -235.7, z: -94, turn: 20 },
];
export const HUB = 475, RADIUS = 10.4, /** how far before the mast its wheel turns */ BEFORE = -2.2;
/** a place at an engine: `u` across, `v` along the way its wind blows (the wheel is at -2.2, the tail at +7.8) */
export function by(e: Engine, u: number, v: number, y = ROAD): V3 { const t = e.turn * Math.PI / 180; return [e.x + Math.cos(t) * u + Math.sin(t) * v, y, e.z - Math.sin(t) * u + Math.cos(t) * v]; }
export const FIVE = ENGINES[3]!, SIX = ENGINES[4]!;

/** the street: from the end of the rock past the wheels that stand, the two sheds and the three houses, between engine five and the rail, and along the keepers' shed to the sixth engine */
export const WAY: readonly (readonly [x: number, z: number, free: number])[] = [[-234.6, -218.6, 3], [-232.6, -214.6, 2.2], [-230.6, -211, 2], [-228.4, -204, 2.4], [-227.4, -198, 3], [-227.2, -190, 3], [-227, -180, 3], [-226.8, -170, 3], [-226, -163, 4], [-225.9, -153, 4], [-225.7, -140, 4], [-225.6, -128, 4], [-225.6, -121, 3.6], [-224.45, -115.5, 2.2], [-224.6, -108.5, 2.2], [-226.4, -103.5, 3.2], [-227.1, -97.4, 3], [-228.2, -92.8, 2.4]];
/** a drum at the rail across from the fruit, and the rope beside it */
export const DRUM = { x: -223.62, z: -129.05 } as const;
/** the mouth of the gangway to the Last Stair. Barred until that stair is open: then the bars go, and it becomes a way of the card */
export const MOUTH = { x: -223, north: -126.4, south: -124.6, high: 2.1 } as const;
/** the head of the stair that comes up out of the gorge, behind the grease shed: the way in on foot (../last-stair). Barred as long as that is shut */
export const STAIR = { x: -225.25, north: -187.3, south: -183.5, high: 2.2 } as const;
/** the middle of the students' ground, past the last wheel */
export const YARD = { x: -236.9, z: -219.6 } as const;
/** two who eat by the fire sit on these */
export const CRATES = [{ x: -240.8, z: -212.75 }, { x: -240.8, z: -211.85 }] as const;
/** the tea board before the wall at the end, and which way whoever sells there looks */
export const TEA = { x: -235.6, z: -225, turn: 0 } as const;
/** the lip before the sheds, up to where one steps into the sky cable (../sky-cable) and from there on */
const NEAR: readonly V2[] = [[-223, -124.6], [-223.1, -114], [-223.3, -108], [-223.9, -103]], FAR: readonly V2[] = [[-224.7, -97.6], [-225.9, -92.2], [-226.6, -90.8]];
/** the two sides of that opening: north -1, south 1 */
export const gap = (k: number): V2 => [LIP_GAP.x + k * LIP_GAP.half * LIP_GAP.dx, LIP_GAP.z + k * LIP_GAP.half * LIP_GAP.dz];
/** the whole of that lip, as if there were no opening in it */
export const RAIL: readonly V2[] = [...NEAR, ...FAR];
/** At the meter shed a narrow return leads onto the public stair.
 * Both posts lie on the old slant, above the solid landing at x −224. */
const returnAt = (z: number): V2 => [-224.7 + .3 * (z + 172) / 6.5, z];
/** Fold the facing rail down the side of the opening. The return turns
 * south along this rail before reaching the head of the first flight. */
export const STRING: readonly [V2, V2] = [[-223.08, -169.53], [-223.08, -165.73]];
/** The open edge over the gorge, each list from north to south. The first two are the houses' and the sheds', with the gangway to the Last Stair between them; the others are the
 *  north's: round the end of the rock to the wind reader's hut, from there to the stair, and from the stair to the houses */
export const LIP: readonly (readonly V2[])[] = [[[-223.4, -163.4], [-223.3, -150], [-223.1, -138], [-223, -126.4]], SKY ? [...NEAR, gap(-1)] : RAIL,
  [[-234.5, -226.5], [-232.4, -221], [-230.3, -216.4]], winds[0], [[-225.25, -183.5], [-225, -179], [-224.7, -172], returnAt(-169.25)], ...(SKY ? [[gap(1), ...FAR]] : []), winds[1], winds[2], [returnAt(-166.85), [-224.4, -165.5], [-223.4, -163.4]]];
/** the parapet round the yard of engine five and behind the shed, what ends the row in the south, and the same in the north */
export const BACK: readonly (readonly V2[])[] = [[[-239, -121.2], [-241.5, -119.6], [-241.5, -108.2]], [[-241.5, -104.6], [-241.5, -88.1], [-229.6, -88.1], [-226.6, -90.8]], [[-234.5, -226.5], [-241.5, -226.5], [-241.5, -204], [-241.5, -182], [-241.5, -160.6], [-239.9, -159.6]]];
/** the bolted gate to the deck behind the sixth engine, between them */
export const GATE = { x: -241.5, z: -106.4, wide: 3.6 } as const;

/** The board lift on engine five's mast, which the wheel drives, and the deck it goes to, under the wheel's lowest blade */
export const LIFT = { u: -4.7, v: 0, half: .85, top: 463.6 } as const;
export const DECK = { u0: -3.75, u1: 1.6, v0: -1.25, v1: 3.2, y: LIFT.top } as const;
/** its brake stands by the way, in sight of both ends of the street */
export const BRAKE = { x: -226.7, z: -114.8, turn: 180 } as const;
/** Where engine five's gust runs along the street: from under the wheel to the end of its shed. It blows south, along the rail and never across it */
export const GUST = { from: [-227.2, -108.4] as V2, to: [-226.9, -96.4] as V2, half: 2.6 } as const;
/** the city's two sheds, which are drawn here anew: a finger's breadth round its walls */
export interface Shed { id: 'meters' | 'grease'; x0: number; x1: number; z0: number; z1: number; top: number }
export const SHEDS: readonly Shed[] = [{ id: 'meters', x0: -235.47, x1: -229.72, z0: -170.93, z1: -164.17, top: 453.75 }, { id: 'grease', x0: -236.75, x1: -230.8, z0: -191.3, z1: -184.35, top: 456.75 }];
