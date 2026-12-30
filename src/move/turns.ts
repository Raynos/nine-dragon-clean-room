// The lens turned towards something by itself, for as long as he lets it.
import type { SpringCamera } from '../actors/camera';
import { angDiff, clamp } from '../core/rng';

/** A reverse reveal used to turn almost a sixth of a circle in its first
 * tenth of a second. Build angular speed, then brake within the remaining
 * travel, allowing for one frame's movement. Rates in radians and seconds. */
const SPEED = 3.4, PUSH = 14;
function pan(cam: SpringCamera, aim: () => number | null, still: () => boolean, wait: boolean): (dt: number) => void {
  let last = cam.yaw, on = true, rate = 0;
  return dt => {
    if (!on || dt <= 0) return;
    if (Math.abs(angDiff(last, cam.yaw)) > .02) { on = false; return; }
    const target = aim();
    if (target === null || !still()) { rate = 0; on = wait; last = cam.yaw; return; }
    const d = angDiff(cam.yaw, target), left = Math.abs(d);
    const half = PUSH * dt / 2;
    const brake = Math.sqrt(2 * PUSH * left + half * half) - half;
    const want = Math.sign(d) * Math.min(SPEED, brake, left * 5.8);
    rate += clamp(want - rate, -PUSH * dt, PUSH * dt);
    last = cam.yaw += Math.sign(rate) * Math.min(Math.abs(rate) * dt, left);
    if (!wait && left < .002) on = false;
  };
}

/** The lens comes round to `to` by itself, as long as he leaves it alone and stands: whoever turns it, or walks, has it at once and for good */
export function comes(cam: SpringCamera, to: number, still: () => boolean): (dt: number) => void {
  return pan(cam, () => to, still, false);
}

/** The same towards a place, while somebody has a moment to look: it waits until he stands, and only a hand on the lens ends it for good */
export function looksAt(cam: SpringCamera, at: () => { x: number; z: number } | null, from: { x: number; z: number }, still: () => boolean): (dt: number) => void {
  return pan(cam, () => {
    const p = at();
    return p && Math.atan2(from.x - p.x, from.z - p.z);
  }, still, true);
}
