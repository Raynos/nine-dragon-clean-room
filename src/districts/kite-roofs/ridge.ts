// The kite ridge, the Kite Roofs' second piece: seven houses under one long roof north of the engine house, a walk three metres wide on top and tiles that
// fall away on both sides. Measured on the city's own houses, whose bodies stay solid. Not in the card yet: this piece is not ready.
import type { Solid } from '../../core/place';

export const EAVES = 419.1, /** the boards on top */ WALK = 423.15;
/** One of the seven houses: the middle of its roof, how long that is along the ridge, and how it is turned, in degrees as the city has it (90: along z) */
export interface Roof { x: number; z: number; long: number; yaw: number }
const roof = (x: number, z: number, long: number, yaw: number): Roof => ({ x, z, long, yaw });
export const ROOFS: readonly Roof[] = [roof(179.81, -182.84, 8.05, 88.59), roof(180.04, -190.59, 7.75, 87.94), roof(180.36, -198.39, 7.54, 87.31), roof(180.83, -204.54, 5.4, 85.84), roof(181.94, -209.94, 6.47, 84), roof(183.66, -215.3, 6.13, 82.21), roof(186.01, -220.84, 5.12, 80.59)];
/** half as wide as the walk, and as the roof at its eaves */
export const TOP = 1.5, REACH = 5.75;
/** its eight courses of tiles, one over the other: so high each begins, and half as wide as it is */
export const COURSES = Array.from({ length: 8 }, (_, i) => ({ y: EAVES + .005 + i * .4757, half: REACH - i * .725 }));
/** the ridge's middle at that z */
export function ridge(z: number): number { const i = Math.max(1, ROOFS.findIndex((r) => r.z <= z)), n = z < ROOFS.at(-1)!.z ? ROOFS.length - 1 : i, a = ROOFS[n - 1]!, b = ROOFS[n]!; return a.x + (b.x - a.x) * (a.z - z) / (a.z - b.z); }
/** boards laid over the tiles beside the engine house's roof, on both sides: up to the walk from there */
export const LADDERS = [-1, 1].map((side) => ({ side, z: -179.65, wide: 1.3, x0: 179.81 + side * 5.15, y0: 419.75, x1: 179.81 + side * 1.35, y1: WALK + .02 }));
export const ladderSolids = (): Solid[] => LADDERS.map(({ z, wide, x0, y0, x1, y1 }) => { const a = Math.atan2(y1 - y0, x1 - x0), t = Math.cos(a) < 0 ? a - Math.PI : a, n = .06; return { tone: 'wall', x: (x0 + x1) / 2 + Math.sin(t) * n, y: (y0 + y1) / 2 - Math.cos(t) * n, z, hx: Math.hypot(x1 - x0, y1 - y0) / 2, hy: n, hz: wide / 2, rot: { x: 0, y: 0, z: Math.sin(t / 2), w: Math.cos(t / 2) } }; });

/** Nets under the eaves on both sides and round the north gable, at the height of the engine house's, whose they carry on: whoever slips on the tiles lies in one.
 *  A square one to a house; where the next stands further east, a corner of rim closes the step */
export const NETTED = 418, OUT = 8.9, NORTH_END = -223.5;
interface Net { x0: number; x1: number; z0: number; z1: number }
const joint = (i: number): number => (ROOFS[i]!.z - ROOFS[i]!.long / 2 + ROOFS[i + 1]!.z + ROOFS[i + 1]!.long / 2) / 2;
const spans = ROOFS.map((r, i) => ({ x: r.x, z1: i ? joint(i - 1) : -178.75, z0: i < ROOFS.length - 1 ? joint(i) : NORTH_END }));
const last = spans.at(-1)!, FAR = NORTH_END - 3.2;
export const RIDGE_NETS: readonly Net[] = [...spans.flatMap(({ x, z0, z1 }) => [{ x0: x - OUT, x1: x - 4.9, z0, z1 }, { x0: x + 4.9, x1: x + OUT, z0, z1 }]), { x0: last.x - OUT, x1: last.x + OUT, z0: FAR, z1: NORTH_END }];
/** its outer rim, from the engine house's west corner round the north end to the east corner */
export const RIM: readonly (readonly [x: number, z: number])[] = (() => { const w = (x: number): number => x - OUT + .1, e = (x: number): number => x + OUT - .1; return [...spans.flatMap(({ x, z0, z1 }, i): [number, number][] => [[w(x), z1], [w(x), i === spans.length - 1 ? FAR + .1 : z0]]), ...[...spans].reverse().flatMap(({ x, z0, z1 }, i): [number, number][] => [[e(x), i ? z0 : FAR + .1], [e(x), z1]])]; })();
/** (run round this way, the drop is on the far side of each piece: -1) */
export const ridgeRims = (): Solid[] => RIM.slice(1).flatMap(([x, z], i) => { const [a, c] = RIM[i]!, long = Math.hypot(x - a, z - c); if (long < .02) return []; const t = Math.atan2(c - z, x - a) / 2; return [{ tone: 'wall' as const, x: (x + a) / 2, y: NETTED + 6.5, z: (z + c) / 2, hx: long / 2 + .05, hy: 6.6, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: -1 as const }]; });
