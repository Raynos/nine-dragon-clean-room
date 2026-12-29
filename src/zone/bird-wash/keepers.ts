// The keeper on the stair makes the call. The reply comes from the person
// under the eave, beside the bird. Neither replaces the old cage walkers.
import type { Vec } from '../../core/hook';
import type { Live } from '../../crowd/view';
import { visitRoute } from '../neighbourhood/residents';
import { WINDOW } from '../neighbourhood/the-well/orders';
import type { Life } from '../neighbourhood/work';
import { brings } from '../people';
import type { Zone } from '../open';
import { position, working } from './mechanism';
import { basket, beside, brake, lift, lower, rail, upper } from './site';

export const court = 'spout-court';
const facing = (p: Vec, q: Vec) => Math.atan2(q.x - p.x, q.z - p.z);
const perch = beside(.13, 2.085, .25);
const above = { ...upper[0], y: upper[0].y + 1.58 }, below = { ...lower[0], y: lower[0].y + 1.56 };

function post(high: boolean) {
  const [a, b] = high ? upper : lower;
  return visitRoute({
    id: high ? 'bird-stair' : 'bird-eave',
    voice: high ? 'granny' : 'porter',
    coat: high ? [.18, .36, .34] : [.44, .17, .048],
    arrives: (_, h) => working(h), pace: high ? .91 : 1.03,
    path: [
      { at: a, wait: 4, facing: facing(a, high ? below : perch), pose: 'fold' },
      { at: b, wait: 5, facing: facing(b, high ? rail : brake), pose: high ? 'behind' : 'points' },
    ],
  });
}

export function keepers(o: Zone, life: Life): () => void {
  const top = post(true), foot = post(false), here: Live[] = [];
  const moving = { ...basket };
  return brings(o.game.scene, {
    on: court, box: { min: lower[0], max: { ...upper[0], x: upper[1].x } }, wakes: 38, mute: true,
    now() {
      here.length = 0;
      const { visit } = o;
      if (!working(visit.hour)) return here;
      const t = visit.city.clock.now, school = life.read(WINDOW);
      // Match the real clapper in school.ts only once the school line is
      // mended. Until then this household simply watches its own bird.
      const answered = school?.result === 'won';
      const shared = answered && school?.choice === 'shared';
      const period = !answered ? 20 : shared ? 23 : 18;
      const beat = t % period;
      // One short inspection round between calls. Both reach their mark
      // again by 11 s. Keep them there until the next call.
      const phase = beat < 11 ? beat : 0;
      const aunt = top(phase, visit.hour), boy = foot(phase, visit.hour);
      if (!aunt || !boy) return here;
      aunt.look = boy.look = null;
      const travel = position(visit);
      if (travel > 0 && travel < 1) {
        moving.y = basket.y + lift.run * travel;
        aunt.look = boy.look = moving;
        if (aunt.idle) aunt.pose = 'winds';
        if (boy.idle) boy.pose = 'up';
      } else if (beat >= period - 1.5 || beat < 3.6) {
        aunt.look = below;
        aunt.pose = !answered || beat >= period - 1.5 ? 'listen' : beat < (shared ? 3 : 1.2) ? 'calls' : 'points';
        boy.look = beat < 1.4 || beat >= period - 1.5 ? above : perch;
        boy.pose = boy.look === above ? 'up' : answered ? 'calls' : 'points';
        boy.facing = facing(boy.pos, boy.look);
      }
      here.push(aunt, boy);
      return here;
    },
  });
}
