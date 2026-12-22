// A turn that looks along a line and leans about it, as a car on it does (core/rides.ts): the rock and the beams lean with it.
import type { Quat } from '../core/physics';

const times = (a: Quat, b: Quat): Quat => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
export function along(dx: number, dy: number, dz: number, lean = 0): Quat {
  const yaw = Math.atan2(dx, dz) / 2, pitch = -Math.atan2(dy, Math.hypot(dx, dz)) / 2;
  return times(times({ x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) }, { x: Math.sin(pitch), y: 0, z: 0, w: Math.cos(pitch) }), { x: 0, y: 0, z: Math.sin(lean / 2), w: Math.cos(lean / 2) });
}
