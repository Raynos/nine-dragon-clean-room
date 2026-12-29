import { bakeNoise } from '../../../look/noise';
import { steamMesh } from '../../../look/parts/steam';
import type { Asked, Looks } from '../../city/district';
import { shapesOf } from '../../city/shapes';
import type { Ground } from '../../grounds';
import type { BuiltRoom } from '../open/sites';
import { place } from './plan';

// The steam at all food counters on this block shares a single mist
// texture. Do not pay for a draw when the kitchen lies on a distant level.
export function streetLook(zone: Ground, houses: () => BuiltRoom[]) {
  return async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
    const { prints: _, ...drawing } = await shapesOf(zone.id, { phone });
    const pots = houses().flatMap(({ made, foot, turn }) =>
      made.steams.map(q => ({ ...q, at: place(foot, turn, q.at) })));
    if (!pots.length) return { ...drawing, zone };
    const mist = bakeNoise(), steam = steamMesh(pots, drawing.lamps, mist);
    return { ...drawing, zone, things: [steam.mesh],
      draw(dt, eye) {
        steam.mesh.visible = pots.some(({ at: [x, y, z] }) =>
          Math.abs(y - eye.y) < 9 && Math.hypot(x - eye.x, z - eye.z) < 27);
        steam.time.value += dt;
      },
      end() { mist.dispose(); },
    };
  };
}
