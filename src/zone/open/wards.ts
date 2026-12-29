import { darkWard } from '../neighbourhood/white-wards/breath';
import { carried } from '../neighbourhood/white-wards/chair';
import { hands } from '../neighbourhood/white-wards/hands';
import { onSteps } from '../neighbourhood/white-wards/places';
import { CHAIR } from '../neighbourhood/white-wards/work';
import type { Part, Zone } from '../open';
import { streetLife } from '../street-life';

const watch = 'white-wards.bridge';
const service = new Set(['look', 'wind', 'meter', 'tie', 'one']);

/** A chair, the next knot or a parcel in transit. Dens still owns the
 * patrol. Its pass never stops a fight or puts an awake guard to sleep. */
export function crossing(o: Zone) {
  const { fight, input, game, visit } = o, { passes } = fight.dens, life = streetLife(visit);
  let remove: (() => void) | undefined, working = false, spent = false, time = 0;
  const leave = () => {
    if (!remove) return;
    remove();
    remove = undefined;
    passes.delete(watch);
  };
  const revoke = () => { spent = true; leave(); };
  return {
    start() { working = true; spent = false; },
    stop(done: boolean) { working = false; if (!done) revoke(); },
    tick(dt: number) {
      const h = game.hero;
      if (!onSteps(h.pos)) { leave(); spent = false; return; }
      if (spent) return;
      const slip = life.read(CHAIR);
      if (!carried(visit) && (!slip || slip.result || !service.has(slip.step))) return leave();
      if (!h.grounded || h.dead || darkWard(game.scene) || o.film || (o.played && !working) ||
          fight.fighting || fight.fighter.act || input.isHeld('attack') || input.isHeld('heavy') || input.isHeld('fire')) return revoke();
      if (!remove) {
        if (passes.has(watch)) return;
        passes.add(watch);
        time = 30;
        remove = fight.on(e => { if (e.type === 'hurt' || e.type === 'hit') revoke(); });
      }
      time -= dt;
      if (time <= 0) revoke();
    },
    end: leave,
  };
}

// Follow the city-wide order to the meter counter. Only the ward landings
// and the back of the eye need the player's hands.
export default {
  id: 'wards', places: ['white-wards', 'ring-above'],
  begin(o) {
    const line = crossing(o), local = hands(o, line);
    return {
      tick(dt) { line.tick(dt); local.tick?.(dt); },
      end() { line.end(); local.end?.(); },
    };
  },
} satisfies Part;
