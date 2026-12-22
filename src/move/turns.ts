// The lens turned towards something by itself, for as long as he lets it.
import type { SpringCamera } from '../actors/camera';
import { angDiff } from '../core/rng';

/** The lens comes round to `to` by itself, as long as he leaves it alone and stands: whoever turns it, or walks, has it at once and for good */
export function comes(cam: SpringCamera, to: number, still: () => boolean): (dt: number) => void {
  let last = cam.yaw, on = true;
  return (dt) => {
    const d = angDiff(cam.yaw, to); if (!on || Math.abs(angDiff(last, cam.yaw)) > 0.02 || !still() || Math.abs(d) < 0.02) { on = false; return; }
    last = cam.yaw += d * (1 - Math.exp(-5 * dt));
  };
}
/** The same towards a place, while somebody has a moment to look: it waits until he stands, and only a hand on the lens ends it for good */
export function looksAt(cam: SpringCamera, at: () => { x: number; z: number } | null, from: { x: number; z: number }, still: () => boolean): (dt: number) => void {
  let last: number | null = null, on = true;
  return (dt) => {
    if (last !== null && Math.abs(angDiff(last, cam.yaw)) > 0.02) on = false;
    const p = at(); last = cam.yaw; if (!on || !p || !still()) return;
    last = cam.yaw += angDiff(cam.yaw, Math.atan2(from.x - p.x, from.z - p.z)) * (1 - Math.exp(-3.5 * dt));
  };
}
