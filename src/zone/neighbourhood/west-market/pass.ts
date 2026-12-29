import type { Vec } from '../../../core/hook';
import { LOADS } from '../../../districts/west-market/toll';
import type { Zone } from '../../open';
import type { Life } from '../work';
import { BASKET } from './basket';
import { crossing, middle } from './stops';

export function onReeds(p: Vec): boolean {
  return p.z>=crossing.north && p.z<=crossing.south && p.y>=250 && p.y<=250.48 &&
    Math.abs(p.x-middle(p.z))<=crossing.half;
}

/** Only the two loose handles on the outward trip identify an empty basket.
 * The freight gate checks them in. Other deliveries keep their own hands. */
export function showing(o: Zone, life: Life): boolean {
  const { fight, game:{hero}, input }=o;
  const job=life.read(BASKET);
  return job?.step==='gate' && job.load==='handles' && !job.result &&
    hero.grounded && hero.st==='move' && !hero.how && !o.film && !o.played &&
    !fight.fighting && !fight.fighter.down && !fight.fighter.floored &&
    !fight.fighter.act && !input.isHeld('attack') && !input.isHeld('heavy') && !input.isHeld('fire');
}

export function porterPass(o: Zone, life: Life) {
  const { dens } = o.fight, { hero } = o.game;
  let previous: typeof dens.holds = null;
  const allowed = () => onReeds(hero.pos) && showing(o,life);
  // Grounds can replace its own callback between updates. Never restore an
  // unloaded district, and check the live hands even on the exact hit frame.
  const pass = (id: string): boolean => !!previous?.(id) ||
    (id===LOADS && dens.holds===pass && allowed());
  function end() {
    if (dens.holds===pass) dens.holds=previous;
    previous=null;
  }
  return {
    tick() {
      if (!allowed()) return end();
      if (dens.holds!==pass) { previous=dens.holds; dens.holds=pass; }
    },
    end,
  };
}
