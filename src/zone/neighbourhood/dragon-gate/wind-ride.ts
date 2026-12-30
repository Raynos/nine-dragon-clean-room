import type { Game, Playing } from '../../../../pages/one/types';
import type { Zone } from '../../open';
import { angDiff, clamp, smooth } from '../../../core/rng';
import { LanternWind } from './wind';
import { showIn } from './show';

export function holdsWind(h: Game['hero'], rising: boolean): boolean {
  return rising && !h.busy && !h.rooted && !h.tied && !h.how && !h.people.length && LanternWind.ready(h);
}

/** A second, optional press while the light well is breathing out.
 * Leave the normal controls live. A hand on the lens takes it back. */
export function rideWind({ game, plays }: Pick<Zone, 'game' | 'plays'>): boolean {
  const { hero, cam } = game;
  if (!holdsWind(hero, true)) return false;
  const wind = new LanternWind(hero, game.hand);
  let skip = false, aimed = false;
  const shot = { boom: 1, rise: 0, tilt: 0 };
  const ride: Playing = {
    hands: 'all', shot,
    tick(dt) {
      if (skip || wind.tick(dt) === 'done') return 'done';
      const t = wind.age;
      const flying = smooth(.02, 1.37, t) * smooth(250, 254.3, hero.pos.y);
      shot.boom = 1 + .36 * flying;
      shot.tilt = -.214 * smooth(2.12, 5.8, t) * flying;
      shot.rise = .27 * flying;
      if (cam.handsOff < .16) aimed = true;
      if (!aimed) {
        const yaw = -1.09 + 1.37 * smooth(1.1, 3.72, t) + 1.21 * smooth(3.28, 5.9, t) - 1.49 * smooth(7.6, 10.26, t);
        const by = angDiff(cam.yaw, yaw) * (1 - Math.exp(-dt * 4.4));
        cam.leads(clamp(by, -1.93 * dt, 1.93 * dt));
      }
      return 'on';
    },
    get prompt() {
      if (wind.age < .63 || wind.age > 3.31) return null;
      return { press: 'walk' as const, text: 'Steer your umbrella' };
    },
    skip() { skip = true; },
    stop() { wind.stop(); },
  };
  if (!plays(ride) || !wind.begin()) return false;
  showIn(game.scene)?.scatter?.();
  return true;
}
