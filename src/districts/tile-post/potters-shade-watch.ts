// The rail one landing up is taller than the child's eyes. Watch the
// returning letters from the foot of the first flight, beside the tiles.
import type { Game } from '../../../pages/one/types';
import type { Live } from '../../crowd/view';
import { DAY } from '../../zone/clock';
import { visitRoute } from '../../zone/neighbourhood/residents';
import { brings } from '../../zone/people';
import { afterHours, hourAt, pivot } from './potters-shade-hours';

export const foot = { x: -7.51, y: 64.2, z: -151.6 };
export const waiting = { ...foot, z: -150.58 };

export function watch(game: Game) {
  const at = visitRoute({
    id: 'tile-post/ferry-child', voice: 'bun', child: true,
    coat: [.06, .37, .34], pace: 1,
    path: [
      { at: foot, wait: 6, facing: .66, pose: 'listen' },
      { at: waiting, wait: 8, facing: .32, pose: 'shades' },
    ],
    arrives: () => true,
  });
  let shown: boolean | undefined, heard = -Infinity;
  const here: Live[] = [];
  const stop = brings(game.scene, {
    on: 'tile-post', box: { min: foot, max: waiting }, wakes: 22, mute: true,
    now() {
      here.length = 0;
      const hour = hourAt(game.hero);
      if (hour === undefined) return here;
      const open = !afterHours(hour);
      const child = at(hour * DAY / 24, hour)!;
      // Wait for a turn of the camera before leaving or appearing.
      if (shown === undefined || (shown !== open && !game.fight.seesAt(child.pos))) shown = open;
      if (!shown) return here;
      const age = game.fight.time - heard;
      child.job = null;
      if (open && child.idle && age >= .27 && age < 11) {
        child.look = pivot;
        child.facing = Math.atan2(pivot.x - child.pos.x, pivot.z - child.pos.z);
        if (age < 2 || (age > 5 && age < 7.4)) { child.pose = null; child.job = 'wave'; }
        else child.pose = 'points';
      } else child.look = null;
      here.push(child);
      return here;
    },
  });
  return { answer() { heard = game.fight.time; }, stop };
}
