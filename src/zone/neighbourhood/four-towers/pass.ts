import type { Vec } from '../../../core/hook';
import type { Zone } from '../../open';
import type { Life } from '../work';
import { MINUTE } from './minute';

export const GUARD = 'four-towers.names';
export const STRIP = { west: 129.79, east: 131.61, north: -178.23, south: -162.38 };
export const onStrip = (p: Vec): boolean => p.x >= STRIP.west && p.x <= STRIP.east &&
  p.z >= STRIP.north && p.z <= STRIP.south && p.y > 329.8 && p.y < 333.4;

const signed = new Set(['ticket', 'kitchen', 'bench', 'line', 'peg', 'press', 'swap', 'brake']);
export function hasPass(life: Life): boolean {
  const job = life.read(MINUTE);
  return !!job && (job.result === 'won' || (!job.result && signed.has(job.step)));
}

// The house guard stands still, so a patrol pass would have no effect.
// Leave every other alarm alone, including these guards once roused.
// This hook exists only at the brass strip. Grounds also owns holds and
// can replace it on a district crossing. Never put an old ground back.
export function kitchenPass(o: Zone, life: Life) {
  const { fight, game, input } = o, { dens } = fight;
  let prior: typeof dens.holds = null, showing = false;
  const pass = (id: string): boolean => !!prior?.(id) || (id === GUARD && showing &&
    onStrip(game.hero.pos) && !o.played && !fight.fighting && !fight.fighter.act &&
    !input.isHeld('attack') && !input.isHeld('heavy') && !input.isHeld('fire'));
  function end() {
    if (dens.holds === pass) dens.holds = prior;
    prior = null;
    showing = false;
  }
  return {
    tick() {
      if (!onStrip(game.hero.pos) || !hasPass(life)) { if (showing) end(); return; }
      if (dens.holds !== pass) { prior = dens.holds; dens.holds = pass; }
      showing = true;
    },
    end,
  };
}
