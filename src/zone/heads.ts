// A district's head, beaten for real: his name goes into the hero's own save in the same moment, before any reward is shown.
import type { Fight } from '../combat/fight';
import type { Foe } from '../foes/foe';
import { his } from './street-camps';
import type { Visit } from './visit';

/** Whoever brings a head into a fight says so here, once, with his id (story/forms.json, `head`) */
export function headFight(fight: Fight, visit: Pick<Visit, 'beatHead'>, head: Foe, id: string): void {
  let over = false; head.warden = true;
  fight.on((e) => {
    // (down, or he yields. "give_up" is neither: he has lost sight of the hero and goes home)
    if (over || (e.type !== 'boss_yield' && !(e.type === 'kill' && his(e))) || e.foe !== head) return;
    over = true; visit.beatHead(id);
  }, head);
}
