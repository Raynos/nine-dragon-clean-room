// Nobody stands between the lens and whoever is looked at: what people, their things and the street's furniture put in that
// way goes out in a fine grain, only there and only as far as it is in the way, and is back when it is not. Walls are not
// asked: the camera keeps clear of those by itself (actors/camera.ts).
import * as THREE from 'three/webgpu';
import { clamp, dot, float, fract, length, mix, positionWorld, screenCoordinate, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import type { Vec } from '../core/hook';

/** how wide the way is, and over how much more it closes (m); how far before whoever is looked at it ends; how little height counts (who is in the way goes from hat to shoe: half of somebody is worse than nobody) */
const WIDE = 0.42, SOFT = 0.3, SHORT = 0.75, FLAT = 0.2;
const eye: any = uniform(new THREE.Vector3()), to: any = uniform(new THREE.Vector3(0, -1, 0)), least: any = uniform(0);
let mask: any = null;

/** what stays of a point, 0 to 1: the same sum as the shader's */
export function stays(p: Vec, a: Vec, b: Vec, rest = 0): number {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, long = Math.hypot(dx, dy, dz), end = Math.max(0, long - SHORT), x = p.x - a.x, y = p.y - a.y, z = p.z - a.z;
  const t = Math.min(end, Math.max(0, (x * dx + y * dy + z * dz) / long)) / long, off = Math.hypot(x - dx * t, (y - dy * t) * FLAT, z - dz * t), k = Math.min(1, Math.max(0, (off - WIDE) / SOFT));
  return rest + (1 - rest) * k * k * (3 - 2 * k);
}
/** this material gives way */
export function givesWay<T extends THREE.Material>(m: T): T {
  if (!mask) {
    const d = to.sub(eye), long = length(d).max(0.01), v = positionWorld.sub(eye), t = clamp(dot(v, d).div(long), 0, long.sub(SHORT).max(0)).div(long), off = length(v.sub(d.mul(t)).mul(vec3(1, FLAT, 1)));
    const keep = mix(least, float(1), smoothstep(WIDE, WIDE + SOFT, off)), grain = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)))));
    mask = keep.greaterThan(grain.mul(0.98).add(0.005));
  }
  (m as any).maskNode = mask;
  return m;
}
/** Once a frame, before anything is drawn. `rest`: so much of them stays however much they are in the way (a foe has to be seen) */
export function clearWay(a: Vec, b: Vec, rest = 0): void { eye.value.set(a.x, a.y, a.z); to.value.set(b.x, b.y, b.z); least.value = rest; }
