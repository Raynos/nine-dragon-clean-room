import type { Game, Playing } from '../../../../pages/one/types';
import type { Zone } from '../../open';
import { angDiff, clamp, damp, smooth } from '../../../core/rng';
import { LanternWind } from './wind';
import { showIn } from './show';

function free(h: Game['hero']): boolean {
  return !h.busy && !h.rooted && !h.tied && !h.how && !h.people.length && LanternWind.ready(h);
}

/** He can walk the first kite back before the lights settle. Keep the
 * current open until the viewer can send up another bank of lanterns. */
export function holdsWind(h: Game['hero'], scene: object): boolean {
  return showIn(scene)?.ready === false && free(h);
}

/** A second, optional press while the light well is breathing out.
 * Leave the normal controls live. A hand on the lens takes it back. */
export function rideWind({ game, plays }: Pick<Zone, 'game' | 'plays'>): boolean {
  const { hero, cam } = game;
  if (!free(hero)) return false;
  const wind = new LanternWind(hero, game.hand);
  let skip = false, aimed = false, pan = 0;
  const square = showIn(game.scene);
  let cue: string | undefined;
  let rise = false, pull = false, back = false, fastest = 0;
  const shot = { boom: 1, rise: 0, tilt: 0, vista: false, gaze: 0 as number | null, grip: 0 };
  const out = angDiff(-1.09, cam.yaw);
  const ride: Playing = {
    hands: 'all', shot,
    tick(dt) {
      if (skip || wind.tick(dt) === 'done') return 'done';
      if (!rise && wind.age >= 1.94) {
        rise = true;
        showIn(game.scene)?.salute?.('rise');
      }
      if (!pull && wind.lifting) {
        // The carp feel the wake where his fall actually starts to slow.
        if (-hero.vel.y >= fastest) fastest = -hero.vel.y;
        else {
          pull = true;
          showIn(game.scene)?.pull?.(hero.pos, fastest);
        }
      }
      if (!back && wind.caught) {
        back = true;
        showIn(game.scene)?.salute?.('return');
      }
      const t = wind.course, plunge = wind.diving || wind.lifting;
      shot.vista = t >= .24 && (t < 9.7 || plunge);
      const flying = plunge ? 1 : smooth(.02, 1.37, t) * smooth(250, 254.3, hero.pos.y);
      shot.boom = damp(shot.boom, 1 + .36 * flying, 11, dt);
      shot.rise = damp(shot.rise, .27 * flying, 11, dt);
      if (cam.handsOff < .16) aimed = true;
      // Start following his dive before the normal long-fall camera
      // takes hold. At the bottom look towards the opening in the roof.
      const sky = .116 * smooth(1.39, 3.41, t) * (1 - smooth(5.07, 6.81, t));
      const tilt = plunge ? .22 - .34 * smooth(-6, 12, -hero.vel.y) : (sky - .21 * smooth(5.43, 7.27, t)) * flying;
      shot.tilt = damp(shot.tilt, aimed ? 0 : tilt, wind.lifting ? 2.45 : 6, dt);
      // From under the canopy he has to lift his gaze earlier to see
      // the two ribbons, then find the catch net and the market below.
      const ribbons = .56 * smooth(.08,1.14,t) * (1-smooth(1.73,3.07,t));
      const market = .47 * smooth(5.3,7.36,t) * (1-smooth(8.32,10.25,t));
      shot.gaze = aimed ? null : plunge ? .42 - 1.1 * smooth(-4,14,-hero.vel.y) : ribbons + 1.86*sky - market;
      // Follow the painted tail to the rim, then let the eye settle
      // back onto the route. A manual look or a dive takes priority.
      shot.grip = aimed || plunge ? 0 : smooth(1.53,2.37,t)*(1-smooth(2.73,3.38,t));
      if (!aimed) {
        // Let the shoulder clear the viewer's post before swinging
        // around it. A fast immediate turn can lose him on a phone.
        const start = -1.09 + out * (1 - smooth(0, .91, t));
        let yaw = start + 1.37 * smooth(1.1, 3.72, t) + 1.21 * smooth(3.28, 5.9, t) - 1.49 * smooth(7.6, 10.26, t);
        // The narrow lens can only cover one burst at a time. Find
        // the jade star on the way up, lead the gold over the arch.
        const narrow = smooth(1.28, .47, game.camera?.aspect ?? 1.6);
        if (narrow > 0) {
          const again = wind.lifting ? smooth(249, 260, hero.pos.y) * smooth(0, 5, hero.vel.y) : Number(wind.caught);
          const first = .21 * smooth(3.64, 4.24, t) * (1 - smooth(4.57, 5.65, t));
          const second = -.32 * (1 - smooth(3.8, 4.81, t)) + .19 * smooth(4.1, 4.9, t) * (1 - smooth(5.08, 5.94, t));
          yaw += narrow * (first + again * (second - first));
        }
        const by = angDiff(cam.yaw, yaw) * (1 - Math.exp(-dt * 4.4));
        cam.leads(clamp(by, -1.93 * dt, 1.93 * dt));
      }
      return 'on';
    },
    draw(dt) {
      // The sprung arm can still be rounding the post as the camera
      // turns. Frame the hub from the actual eye. Keep the turn used
      // for walking and the arm's collision response independent.
      if (wind.age > 2.5 || game.camera.aspect >= 1) return;
      const { eye, hub, look } = cam;
      if (aimed || cam.handsOff < .16) pan *= Math.exp(-dt * 14);
      else {
        const x = eye.x - hub.x, z = eye.z - hub.z;
        const weight = smooth(.02, .31, wind.age) * smooth(2.5, 1.3, wind.age)
          * smooth(1, .5, game.camera.aspect) * smooth(.8, 3, Math.hypot(x, z));
        pan = .79 * weight * clamp(angDiff(look.yaw, Math.atan2(x, z)), -.67, .67);
      }
      look.yaw += pan;
    },
    get prompt() {
      if (wind.diving) return { press: 'jump' as const, text: 'Catch the wind' };
      if (wind.canDive) return { press: 'dodge' as const, text: 'Dive into the well' };
      if (wind.age >= .63 && wind.age < 2.32) return { press: 'walk' as const, text: cue ?? 'Steer your umbrella' };
      return null;
    },
    skip() { skip = true; },
    stop() { wind.stop(); square?.fold?.(); },
  };
  if (!plays(ride) || !wind.begin()) return false;
  cue = square?.lines?.();
  square?.scatter?.();
  return true;
}
