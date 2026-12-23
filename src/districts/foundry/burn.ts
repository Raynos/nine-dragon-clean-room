// Whoever steps into the melt while it glows is thrown back to where he came from and burnt a little. It never kills: the last of his health it leaves him.
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { burns } from './beat';
import { CHANNEL, FLOOR, outOf, road } from './where';

/** of his full health; and how fast he flies back (m/s) */
const SHARE = .07, KNOCK = 7;
/** lower than this over the paving his boots are in it: over that he jumps it, or stands on a plate or a kerb */
const OVER = .3;
/** what it does to somebody there: which way he goes, or nothing. `from`: the side he came from, east 1 or west -1 */
export function touch(p: Vec, from: number): { x: number; z: number } | null { if (p.y - FLOOR > OVER || p.y < FLOOR - 1) return null; const { s, q } = outOf(p.x, p.z); if (!burns(s, q)) return null; const r = road(s); return { x: r.az * from, z: -r.ax * from }; }
export function scorches(game: Game): Extra {
  let from = 1;
  return {
    tick() {
      const { hero, fighter } = game.fight, p = hero.pos; if (Math.abs(p.y - FLOOR) > 3) return; const q = outOf(p.x, p.z).q - CHANNEL.q; if (Math.abs(q) > CHANNEL.half + .1) from = Math.sign(q);
      const way = touch(p, from), share = Math.min(SHARE, (fighter.hp - 2) / fighter.maxHp); if (way && share > 0) fighter.scathe('plate', share, { x: way.x, y: 0, z: way.z }, KNOCK, 'stagger');
    }, stop() {},
  };
}
