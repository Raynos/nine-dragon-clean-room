// Out of the old palace (missions/m11-m15.md, M15, part 8). After the dining room nobody speaks: not here, not on the ledge, not at the end. Metres, y up.
import type { Beat } from '../../../pages/one/types';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Goes } from '../plain';
import { lies } from './dining';
import { BLADES, lets, PALACE, room } from './palace';
import { laid } from './table';
import { stands } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI, { hatch, kitchen: K, ledge, duct } = PALACE;
/** of the six behind him so many come through the kitchens, and the others are on the ledge already */ export const INDOORS = 3;
/** one after the other, `from` there */
function blades(game: Game, many: number, from: Vec, first: number): { men: Foe[]; tick(t: number): void; stop(): void } {
  const men: Foe[] = [], { fight } = game, { door, nav } = stands(game); void game.readies?.({ knives: 2, dashsword: 2 }).catch(() => { /* then they are made when they come */ });
  return { men, tick(t) { if (men.length >= many || t < first + men.length * BLADES.every) return; const f = fight.spawn('cleaver_boy', BLADES.level, door.to(from.x, from.y, from.z), { own: OWN[men.length % 2 ? 'dashsword' : 'knives'], facing: PI + door.out, committed: true, ...(nav ? { nav } : {}) }); f.wake(); men.push(f); }, stop() { for (const f of men) if (!f.gone) fight.remove(f); } };
}
/** Through the kitchens, where nobody stops cooking, and out at the coal hatch */
export const kitchen: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('kitchen'); game.light.reset(); lets(game, false); laid(game.scene)?.goes(9); const found = lies(game), c = room(game, { gone: PALACE.many, eight: false, table: false }), { hero } = game, cook = c.cooks[0]!, after = blades(game, INDOORS, V(K.x0 + 3.1, 0.02, PALACE.back + 1), 1.2); let t = 0; cook.put(hatch.x + 1.7, K.far + 1.6, PI); cook.looks = () => hero.pos;
  const playing: Goes = { to: V(hatch.x, 0, K.far), get prompt() { return found.prompt; }, tick(dt) { if (game.fight.fighter.down) return 'lost'; t += dt; found.tick(); after.tick(t); return hero.pos.z < K.far - 0.6 ? 'done' : 'on'; }, stop() { cook.looks = null; after.stop(); } };
  return Object.assign(playing, { men: after.men });
};
/** m past its end: there he is off it, however high */ const CLEAR = 2.5;
/** Along the ledge past a duct that is warm, and off the end of it */
export const along: Beat = ({ game }) => {
  game.put('start'); game.light.reset(); const { hero } = game, after = blades(game, BLADES.after - INDOORS, V(-8.7, 0.05, K.far - 1), 1.4); let t = 0, birds = false;
  const playing: Goes = {
    to: V((ledge.x0 + ledge.x1) / 2, 0, ledge.end), get prompt() { return hero.pos.z < ledge.end + 9 ? { press: 'jump' as const, text: 'Off the end of it' } : null; },
    tick(dt) {
      if (game.fight.fighter.down) return 'lost'; t += dt; after.tick(t); if (!birds && Math.abs(hero.pos.z - duct) < 2) { birds = true; game.sound('rustle', V(ledge.x0 + 1, 1.6, duct)); }
      /* (over its side he hasn't gone the way: he is set back, and nothing is lost; at once if the cliff has caught him there) */ if (hero.pos.z > ledge.end && (hero.pos.y < -3 || (hero.grounded && hero.pos.y < -1.2))) game.put({ at: V(-8.7, 0.05, Math.min(K.far - 1.4, hero.pos.z + 2)), facing: PI });
      /* (a good leap carries him on to the rock beyond it, no metre lower: 13 m off its end he stood there until the time was up) */ const past = ledge.end - hero.pos.z, over = past > CLEAR || (past > 0.2 && hero.pos.y < -1.2); if (over) game.mark('card', 'left'); /* (only if he has not taken it) */ return over ? 'done' : 'on';
    }, stop() { after.stop(); },
  };
  return Object.assign(playing, { men: after.men });
};
