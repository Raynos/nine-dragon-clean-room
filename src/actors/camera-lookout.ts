// The five-second pan from a telescope. The viewpoint owns the bearings and
// the district owns the seat. Survey the very same sweep used by Look out.
import type { Lens, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import type { View } from '../zone/finds';

const LOOK = { secs: 5, back: 3, up: 2.5, side: 0.7, fov: 55 } as const;

export function lookout(v: View, at: Vec, follow?: (at: Vec, t: number) => Lens): Pick<Playing, 'tick' | 'stop' | 'skip' | 'lens'> {
  let t = 0, over = 0, out = false;
  return {
    tick(dt) {
      over += dt;
      return out || over >= LOOK.secs ? 'done' : 'on';
    },
    stop() {},
    skip() { out = true; },
    lens(dt): Lens {
      t = Math.min(LOOK.secs, t + dt);
      if (follow) return follow(at, t);
      const k = t / LOOK.secs, a = v.from + (v.to - v.from) * (k * k * (3 - 2 * k));
      const x = Math.sin(a), z = Math.cos(a);
      const eye = {
        x: at.x - x * LOOK.back - z * LOOK.side,
        y: at.y + LOOK.up,
        z: at.z - z * LOOK.back + x * LOOK.side,
      };
      return { eye, look: { yaw: a + Math.PI, pitch: -(v.down ?? 0.1) }, fov: LOOK.fov, hero: true };
    },
  };
}
