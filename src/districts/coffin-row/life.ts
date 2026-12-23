// What the climb through the homes does while he is near it (Looks.begin): the homes' bodies, the ladder, his pace indoors, and the lens that looks in from over the gorge.
import { atDoor, inSight } from './hall';
import type { Extra, Game } from '../../../pages/one/types';
import type { HoldFace } from '../../move/catches';
import { INDOORS, LADDER, onTheWay, shells, STANDS, underBalcony } from './climb';
import { DollLens } from './lens';
import { into, out, solidOf, TURN, way } from './where';

/** what the picture asks: is he on the way up, so that the walls before him are not drawn, and is he still under the balcony */
export interface Cut { inside: boolean; under: boolean; /** at Chow's doorway; and where her hall can be seen from (hall.ts) */ door: boolean; hall: boolean }
/** the homes themselves: platforms, so that the lens goes through them and he does not */
export const bodies = (): ReturnType<typeof solidOf>[] => [...shells().boxes, ...STANDS].map((b) => solidOf(b, 'floor'));
export const ladder = (): HoldFace => { const { x, z } = out(LADDER.x, 0, LADDER.z), n = way(LADDER.nx, LADDER.nz), y = out(0, 0, 0).y; return { ...LADDER, x, z, nx: n.x, nz: n.z, y0: LADDER.y0 + y, y1: LADDER.y1 + y }; };

export function climbs(game: Game, cut: Cut): Extra {
  const { hero, cam, fight: { phys } } = game, body = phys.platform(bodies()), lens = new DollLens(cam, TURN), rungs = ladder(), holds = hero.catches.holds as HoldFace[];
  phys.movePlatform(body, 0, 0, 0); phys.refreshQueries(); holds.push(rungs); let mine = false;
  const off = (): void => { if (mine) { hero.wade = 1; cam.riding = false; mine = false; } cut.inside = cut.under = cut.door = cut.hall = false; };
  return {
    tick(dt) {
      const p = into(hero.pos), inside = onTheWay(p.x, p.y, p.z, cut.inside ? 0.35 : 0) && !fightOn(game); cut.inside = inside; cut.under = inside && underBalcony(p.y - 0.6); cut.door = atDoor(hero.pos); cut.hall = inSight(hero.pos);
      if (inside) { mine = true; hero.wade = INDOORS; lens.update(dt, true, underBalcony(p.y)); } else if (mine) off();
    },
    sleeps(yes) { if (yes) off(); },
    stop() { off(); const i = holds.indexOf(rungs); if (i >= 0) holds.splice(i, 1); phys.world.removeRigidBody(body); phys.platforms.delete(body); },
  };
}
/** somebody is after him: then the lens is the fight's */
const fightOn = (game: Game): boolean => game.fight.fighting;
