// What a camera shows of a foe, worked out apart from the camera's own code: points all over the body, each one
// on the screen or not, behind a wall or not, behind the hero or not.
import RAPIER from '@dimforge/rapier3d-compat';
import { NEAR, type SpringCamera } from '../../src/actors/camera';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_VEIL, G_WORLD, groups, type Physics } from '../../src/core/physics';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';

const SOLID = groups(0xffff, G_WORLD | G_PLATFORM);
/** nearest the line a-b comes to the upright axis of a body standing at `feet`: closer than its radius hides b */
function covered(a: Vec, b: Vec, feet: Vec, r: number, h: number): boolean {
  for (let i = 1; i < 60; i++) {
    const t = i / 60, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
    const ay = Math.max(feet.y + r, Math.min(feet.y + h - r, y));
    if (Math.hypot(x - feet.x, y - ay, z - feet.z) < r) return true;
  }
  return false;
}
/** the share of the foe that can be seen: 0 to 1 */
export function seen(cam: SpringCamera, phys: Physics, aspect: number, hero: Vec, f: Foe, why?: { off: number; wall: number; hero: number }): number {
  const e = cam.eye, { yaw, pitch } = cam.look, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const tv = Math.tan((cam.fov * Math.PI) / 360), dx = f.pos.x - e.x, dz = f.pos.z - e.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l;
  let n = 0, ok = 0;
  for (const up of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const side of [-0.7, 0, 0.7]) {
    n++;
    const p = { x: f.pos.x + sx * side * f.kind.radius, y: f.pos.y + up * f.kind.height, z: f.pos.z + sz * side * f.kind.radius };
    const x = p.x - e.x, y = p.y - e.y, z = p.z - e.z;
    const ahead = -sy * cp * x + sp * y - cy * cp * z, right = cy * x - sy * z, above = sy * sp * x + cp * y + cy * sp * z;
    if (ahead < 0.1 || Math.abs(right) > ahead * tv * aspect || Math.abs(above) > ahead * tv) { if (why) why.off++; continue; }
    const d = Math.hypot(x, y, z);
    const o = cam.behind ? cam.near * d / ahead : 0; // (the picture begins there)
    if (phys.cast(e.x + x / d * o, e.y + y / d * o, e.z + z / d * o, x / d, y / d, z / d, d - o - 0.02)) { if (why) why.wall++; continue; }
    if (cam.heroShown && covered(e, p, hero, M.bodyRadius, 2 * (M.bodyRadius + M.bodyHalfHeight))) { if (why) why.hero++; continue; }
    ok++;
  }
  return ok / n;
}
/** the share of the screen the hero's body takes, whether or not it is drawn: a ray through each cell of a grid */
export function heroCover(cam: SpringCamera, aspect: number, feet: Vec): number {
  const e = cam.eye, { yaw, pitch } = cam.look, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((cam.fov * Math.PI) / 360);
  const nx = aspect < 1 ? 16 : 32, ny = aspect < 1 ? 32 : 16, r = M.bodyRadius, lo = feet.y + r, hi = lo + 2 * M.bodyHalfHeight;
  let n = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const u = ((2 * (i + 0.5)) / nx - 1) * tv * aspect, v = ((2 * (j + 0.5)) / ny - 1) * tv;
    const dx = -sy * cp + cy * u + sy * sp * v, dy = sp + cp * v, dz = -cy * cp - sy * u + cy * sp * v;
    // nearest the ray comes to the body's axis: a few turns of "nearest on one, then nearest on the other"
    let y = (lo + hi) / 2, d = Infinity;
    for (let k = 0; k < 12; k++) {
      const t = Math.max(0, ((feet.x - e.x) * dx + (y - e.y) * dy + (feet.z - e.z) * dz) / (dx * dx + dy * dy + dz * dz));
      const py = e.y + dy * t;
      y = Math.max(lo, Math.min(hi, py));
      d = Math.hypot(e.x + dx * t - feet.x, py - y, e.z + dz * t - feet.z);
    }
    if (d < r) n++;
  }
  return n / (nx * ny);
}
/** the lens is in something solid. With `feet`, his, it is asked of the picture: right at a wall the picture begins nearer to the lens (cam.near), so less
 *  room will do; and a wall it comes in through is cut away (cam.behind), so then the place where the picture towards his chest begins may not be in one */
export function inSolid(cam: SpringCamera, phys: Physics, feet?: Vec): boolean {
  if (feet && cam.behind) return phys.holds(0.02, cam.begins({ x: feet.x, y: feet.y + 1.25, z: feet.z }));
  return !!phys.world.intersectionWithShape(cam.eye, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball((M.lensRadius - 0.005) * (feet ? Math.min(1, cam.near / NEAR) : 1)), undefined, SOLID);
}
/** the share of the hero that is in the picture: hips, chest and head, on the screen, with no wall before them and the lens not in their coat */
export function heroIn(cam: SpringCamera, phys: Physics, aspect: number, feet: Vec): number {
  if (!cam.heroShown) return 0;
  const e = cam.eye, { yaw, pitch } = cam.look, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((cam.fov * Math.PI) / 360);
  let ok = 0;
  for (const up of [0.8, 1.25, 1.65]) {
    const x = feet.x - e.x, y = feet.y + up - e.y, z = feet.z - e.z, ahead = -sy * cp * x + sp * y - cy * cp * z, d = Math.hypot(x, y, z);
    if (ahead < 0.1 || Math.abs(cy * x - sy * z) > ahead * tv * aspect || Math.abs(sy * sp * x + cp * y + cy * sp * z) > ahead * tv) continue;
    const o = cam.behind ? cam.near * d / ahead : 0;
    if (!phys.cast(e.x + x / d * o, e.y + y / d * o, e.z + z / d * o, x / d, y / d, z / d, Math.max(0, d - o - M.bodyRadius), G_WORLD | G_PLATFORM | G_VEIL)) ok++;
  }
  return ok / 3;
}
