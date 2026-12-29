// The seam runs under the lower market of The Well. All dimensions in metres.
// Use tent 163425's closed left wall. Its counter opens towards local -z.
import type { Vec } from '../../core/hook';

export const counter = { x: 26.3, y: 100, z: 17.63 };
export const turn = 38.66;
const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
export function byTent(x: number, height: number, z: number): Vec {
  return { x: counter.x + c * x + s * z, y: counter.y + height, z: counter.z - s * x + c * z };
}

export const socket = { x: 20.89, y: 100, z: 19.86 };
export const brake = byTent(-1.815, 0, 1.11);
export const rail = { x: 27.19, y: 111.10, z: 20.83 }; // post pair 51695
export const wall = byTent(-1.7, 0, 0);
export const forward = turn - 90;
// The open side of the wash faces out from the seller's closed left wall.
export function beside(x: number, y: number, z: number): Vec {
  return byTent(-1.7 - z, y, x);
}
export function local(p: Vec): [number, number, number] {
  const x = p.x - wall.x, z = p.z - wall.z;
  return [x*s + z*c, p.y - wall.y, z*s - x*c];
}
export const lower = [
  { x: 24.65, y: 100, z: 20.14 },
  { x: 25.02, y: 100, z: 20.84 },
] as const;
export const upper = [
  { x: 27.55, y: 110, z: 21.25 },
  { x: 27.83, y: 110, z: 20.98 },
] as const;

// The passenger here is an empty basket. The bird stays on its perch.
// Opposite branches of the same continuous rope run in the sheaves.
export const lift = {
  x: -1.935, z: 2.018, radius: .186, foot: 2.335, head: 11.65,
  low: 2.24, run: 8.20,
};
export const basket = byTent(lift.x, lift.low, lift.z + lift.radius);
export const weight = byTent(lift.x, lift.low + lift.run, lift.z - lift.radius);
