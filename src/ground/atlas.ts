// All authored positions use metres relative to the square. Once a position leaves
// this file it is in the physical cube, whose origin is at the very bottom.
import { SLICE } from '../../docs/v2/stack-plan.slice.mjs';
import type { Vec } from '../core/hook';
import type { P3, Span } from '../places/build';

export const SQUARE_Y = 250;
export const DISTRICTS = {
  square: { id: 'dragon-gate-square', name: 'Dragon Gate Square', zh: '龍門廣場', first: 'S1' },
  station: { id: 'through-tower-station', name: 'Through-Tower Station', zh: '穿樓站', first: 'T1' },
  market: { id: 'west-market', name: 'West Market', zh: '西市', first: 'K1' },
  steps: { id: 'eighteen-steps', name: 'Eighteen Steps', zh: '十八梯', first: 'E1' },
  ward: { id: 'taiping-ward', name: 'Taiping Ward', zh: '太平坊', first: 'W1' },
  vein: { id: 'dragon-vein', name: 'Dragon Vein', zh: '龍脈', first: 'V1' },
} as const;
export type District = keyof typeof DISTRICTS;
export const ORDER = Object.keys(DISTRICTS) as District[];
export type StreetId = (typeof DISTRICTS)[District]['id'];
export type Rect = readonly [west: number, east: number, north: number, south: number];
export interface Floor {
  id: string; district: District; place: District | 'roofs' | 'bridges'; name: string;
  kind: string; floor: Rect; axis: 'x' | 'z'; y: Span; h: number; roof: boolean;
  inside?: string; mark?: readonly [string, number, number, number];
}
export interface Point {
  id: string; district: District; name: string; at: P3; kind: string; floor: string;
}
export interface Gate {
  from: string; to: string; district: District; at: P3; axis: 'x' | 'z'; width: number;
}
export interface Edge {
  floor: string; side: 'west' | 'east' | 'north' | 'south'; from: P3; to: P3; open: boolean;
  landing?: string; at?: P3; up?: string;
}
export interface Grate { floor: string; at: P3; size: Span }
export interface StackPlan {
  edges: Edge[]; grates: Grate[]; mass: { min: P3; max: P3 }[];
  floors: Floor[]; anchors: Point[]; gates: Gate[];
  rail: { line: P3[]; stops: [District, number, number][]; dwell: number; accel: number; speed: number };
}
export const world = ([x, y, z]: P3): P3 => [x, y + SQUARE_Y, z];
export const FLOORS = SLICE.floors.map((s): Floor => ({
  ...s, y: [s.y[0] + SQUARE_Y, s.y[1] + SQUARE_Y],
  mark: s.mark && [s.mark[0], s.mark[1], s.mark[2] + SQUARE_Y, s.mark[3]],
}));
// A missed landing has left the slice once even the lowest paving is
// overhead. The unbuilt lower city extends much farther down.
export const STACK_FALL_Y = Math.min(...FLOORS.flatMap(f => f.y)) - 1.8;
export const EDGES = SLICE.edges.map((e): Edge => ({ ...e, from: world(e.from), to: world(e.to), at: e.at && world(e.at) }));
export const GRATES = SLICE.grates.map((e) => ({ ...e, at: world(e.at) }));
export function pavingHoles(f: Floor) {
  return GRATES.filter((g) => g.floor === f.id).map(({ at: [x, , z], size: [w, d] }) =>
    [[x - w / 2, x + w / 2], [z - d / 2, z + d / 2]] as const);
}
export const GATES = SLICE.gates.map((g) => ({ ...g, at: world(g.at) }));
export const POINTS = SLICE.anchors.map((a) => ({ ...a, at: world(a.at) }));
export const RAIL = { ...SLICE.rail, line: SLICE.rail.line.map(world) };
const labels = new Map(POINTS.map((a) => [a.id, a]));
const parts = new Map<string, Floor[]>();
for (const f of FLOORS) {
  if (!parts.has(f.id)) parts.set(f.id, []);
  parts.get(f.id)!.push(f);
}
export function point(id: string): Point {
  const a = labels.get(id);
  if (!a) throw new Error('Unknown city anchor ' + id);
  return a;
}
export function legs(id: string): Floor[] {
  const fs = parts.get(id);
  if (!fs) throw new Error('Unknown city floor ' + id);
  return fs;
}
export const streetName = (f: Floor): string => DISTRICTS[f.district].id + '/' + f.id;
export const role = (a: Point): string => DISTRICTS[a.district].id + ':' + a.id;
const limit = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export function height(f: Floor, x: number, z: number): number {
  const [x0, x1, z0, z1] = f.floor;
  const t = f.axis === 'x' ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0);
  return f.y[0] + (f.y[1] - f.y[0]) * limit(t, 0, 1);
}
/** A location on the inclined surface. u, v are fractions east and south. */
export function onFloor(f: Floor, u = 0.5, v = 0.5): P3 {
  const [x0, x1, z0, z1] = f.floor, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v;
  return [x, height(f, x, z), z];
}
/** A broad district box can include several streets at once. Look up the floor
 * under the player's boots first, and allow a little air for a jump or hook. */
export function floorNear(p: Vec, radius = 12): Floor | null {
  let best: Floor | null = null, bestSq = radius * radius;
  for (const f of FLOORS) {
    const [x0, x1, z0, z1] = f.floor;
    const x = limit(p.x, x0, x1), z = limit(p.z, z0, z1);
    const dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz;
    if (d > bestSq) continue;
    const h = height(f, x, z) - p.y;
    // Prefer a floor a metre below to a roof a metre above.
    const sq = d + h * h * (h > 0.55 ? 3 : 1);
    if (sq < bestSq || (sq === bestSq && f.inside && !best?.inside)) { bestSq = sq; best = f; }
  }
  return best;
}
