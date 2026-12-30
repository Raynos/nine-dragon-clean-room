// The second skewer stand faces east across the opening. Both catches
// come back to the same family, under the two ends of one striped cloth.
import type { KiteHook, Silk } from './silk';

export const peg: Record<Silk, KiteHook> = {
  red: { at: { x: -13.16, y: 252.16, z: 112.19 }, yaw: Math.PI / 2 + .045 },
  jade: { at: { x: -13.16, y: 252.16, z: 113.81 }, yaw: Math.PI / 2 - .045 },
};
export const counter = { x: -13.16, y: 250.03, z: 113 };
export const hawker = { x: -14.75, y: 250.03, z: 115.05 };
