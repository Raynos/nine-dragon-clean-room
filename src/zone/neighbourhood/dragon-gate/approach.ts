import type { SpringCamera } from '../../../actors/camera';
import type { Vec } from '../../../core/hook';
import { G_PLATFORM, G_SHELL, G_WORLD, type Physics } from '../../../core/physics';
import { angDiff, lerp, smooth } from '../../../core/rng';
import { M } from '../../../metrics';
import type { Lens } from '../../../../pages/one/types';
import { followWishes } from './show';

type Camera = Pick<SpringCamera, 'eye' | 'look' | 'near' | 'roll' | 'fov' | 'heroShown'>;
type Sweep = Pick<Physics, 'sweepBall'>;

// From the street the eyepiece is on top of a post. Rise over the
// viewer's shoulder, cross the rail, then settle just beyond the glass.
function arc(a: Vec, b: Vec, k: number, rise: number): Vec {
  const bend = 4 * k * (1 - k);
  return { x: lerp(a.x, b.x, k) + bend * .42, y: lerp(a.y, b.y, k) + bend * rise, z: lerp(a.z, b.z, k) };
}

function clear(a: Vec, b: Vec, phys: Sweep): number {
  for (const height of [.49, .98, .19]) {
    let prev = a, safe = true;
    for (let i = 1; i <= 9; i++) {
      const p = arc(a, b, i / 9, height);
      const x = p.x - prev.x, y = p.y - prev.y, z = p.z - prev.z, d = Math.hypot(x, y, z);
      if (d > .0001 && phys.sweepBall(M.lensRadius + .02, prev.x, prev.y, prev.z, x / d, y / d, z / d, d, G_WORLD | G_SHELL | G_PLATFORM) + .0001 < d) {
        safe = false; break;
      }
      prev = p;
    }
    if (safe) return height;
  }
  return 0;
}

/** Five seconds including the approach and pullback. Keep the ordinary
 * lens running beneath the shot so the last frame matches its exact pose. */
export function approach(home: Camera, phys: Sweep): (at: Vec, t: number) => Lens {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return followWishes;
  let rise: number | undefined;
  return (at, t) => {
    const view = followWishes(at, t + .94 * smooth(1.48, 4.05, t));
    if (rise === undefined) {
      const turn = angDiff(home.look.yaw, view.look.yaw);
      rise = Math.abs(turn) > 2.44 ? 0 : clear(home.eye, view.eye, phys);
    }
    if (!rise) return followWishes(at, t);
    const k = smooth(0, 1.06, t) * (1 - smooth(3.87, 4.94, t));
    if (k === 1) return view;
    const { eye, look } = home;
    return {
      eye: arc(eye, view.eye, k, rise),
      look: {
        yaw: look.yaw + angDiff(look.yaw, view.look.yaw) * k,
        pitch: lerp(look.pitch, view.look.pitch, k),
      },
      fov: lerp(home.fov, view.fov, k), roll: home.roll * (1 - k),
      near: lerp(home.near, .1, k), hero: k < .94 && home.heroShown,
    };
  };
}
