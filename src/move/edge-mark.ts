// Where the mark on his landing is drawn. In a long fall the lens is near him, and the place he will land on is under the picture:
// then its mark stands at the picture's lower edge, on the side where the place lies, and goes along it as he steers. Under the
// phone's buttons there is just room for it. Plain numbers, no three.js.
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';

/** how a lens looks: src/actors/camera.ts is one */
export interface View { eye: Vec; look: { yaw: number; pitch: number }; fov: number; near: number }
/** At the edge: how low it stands, how far out it may go, and how large it is, as shares of half the picture (height, width, height). On an upright phone, and on any other screen */
export const EDGE = { tall: { y: -0.955, x: 0.85, r: 0.0345 }, wide: { y: -0.925, x: 0.9, r: 0.065 } } as const;

/** in the picture, -1 to 1 across and up; `edge`: the place itself is out of it */
export interface MarkAt { x: number; y: number; edge: boolean }
export function markAt(v: View, aspect: number, p: Vec): MarkAt {
  const { x: ex, y: ey, z: ez } = v.eye, dx = p.x - ex, dy = p.y - ey, dz = p.z - ez, sy = Math.sin(v.look.yaw), cy = Math.cos(v.look.yaw), sp = Math.sin(v.look.pitch), cp = Math.cos(v.look.pitch), t = Math.tan((v.fov * Math.PI) / 360);
  const ahead = -sy * cp * dx + sp * dy - cy * cp * dz, right = (cy * dx - sy * dz) / (t * aspect), up = (sy * sp * dx + cp * dy + cy * sp * dz) / t, e = aspect < 1 ? EDGE.tall : EDGE.wide;
  if (ahead > 0.05 && Math.abs(right) < 0.97 * ahead && up < 0.97 * ahead && up > e.y * ahead) return { x: right / ahead, y: up / ahead, edge: false };
  // (along the line from the middle of the picture to where it would be: however far down it is, the side is right)
  return { x: clamp((right / Math.max(1e-3, Math.abs(up))) * -e.y, -e.x, e.x), y: e.y, edge: true };
}
/** the same place, a little before the lens, and how large the mark is there (m) */
export function edgePlace(v: View, aspect: number, m: MarkAt): { at: Vec; size: number } {
  const d = Math.max(1, v.near * 1.5), t = Math.tan((v.fov * Math.PI) / 360) * d, x = m.x * t * aspect, y = m.y * t, sy = Math.sin(v.look.yaw), cy = Math.cos(v.look.yaw), sp = Math.sin(v.look.pitch), cp = Math.cos(v.look.pitch);
  return { at: { x: v.eye.x + cy * x + sy * sp * y - sy * cp * d, y: v.eye.y + cp * y + sp * d, z: v.eye.z - sy * x + cy * sp * y - cy * cp * d }, size: (aspect < 1 ? EDGE.tall : EDGE.wide).r * t };
}
