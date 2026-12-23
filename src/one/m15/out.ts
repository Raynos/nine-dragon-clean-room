// Out of the old palace (missions/m11-m15.md, M15, part 8). After the dining room nobody speaks: not here, not on the ledge, not at the end. Metres, y up.
import type { Beat } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Goes } from '../plain';
import { lies } from './dining';
import { BLADES, lets, PALACE, room } from './palace';
import { laid } from './table';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI;
/** Nobody speaks. Through the kitchens, out at the hatch, along the ledge past a duct that is warm, and off the end of it */
export const out: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('kitchen'); game.light.reset(); lets(game, false); laid(game.scene)?.goes(9); const found = lies(game), c = room(game, { gone: PALACE.many, eight: false, table: false }), { fight, hero } = game, { hatch, kitchen: k, ledge, duct } = PALACE, men: Foe[] = [], cook = c.cooks[0]!; let t = 0, birds = false; cook.put(hatch.x + 1.7, k.far + 1.6, PI); cook.looks = () => hero.pos; void game.readies?.({ knives: 3, dashsword: 3 }).catch(() => { /* then they are made when they come */ });
  const outside = (): boolean => hero.pos.z < k.far - 0.5, playing: Goes = {
    get to() { return outside() ? V((ledge.x0 + ledge.x1) / 2, 0, ledge.end) : V(hatch.x, 0, k.far); },
    get prompt() { return outside() && hero.pos.z < ledge.end + 9 ? { press: 'jump' as const, text: 'Off the end of it' } : found.prompt; },
    tick(dt) {
      if (fight.fighter.down) return 'lost'; t += dt; found.tick(); if (men.length < BLADES.after && t > 1.2 + men.length * BLADES.every) { const f = fight.spawn('cleaver_boy', BLADES.level, V(PALACE.kitchen.x0 + 3.1, 0.02, PALACE.back + 1), { own: OWN[men.length % 2 ? 'dashsword' : 'knives'], facing: PI, committed: true }); f.wake(); men.push(f); }
      if (!birds && Math.abs(hero.pos.z - duct) < 2) { birds = true; game.sound('rustle', V(ledge.x0 + 1, 1.6, duct)); } const over = hero.pos.z < ledge.end - 0.2 && hero.pos.y < -1.2; if (over) game.mark('card', 'left'); /* (only if he has not taken it) */ return over ? 'done' : 'on';
    },
    stop() { cook.looks = null; for (const f of men) if (!f.gone) fight.remove(f); },
  };
  return Object.assign(playing, { men });
};
