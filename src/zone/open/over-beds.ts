// Coffin Row: whoever lives in the three homes he climbs through has something to say about it (src/districts/coffin-row/remarks.ts). Captions only, and never in a fight.
import { homeAt, Remarks } from '../../districts/coffin-row/remarks';
import { into } from '../../districts/coffin-row/where';
import type { Part } from '../open';

export default {
  id: 'over-beds', places: ['coffin-row'],
  begin({ game, mmo, clock }) {
    const says = new Remarks(clock.day());
    return { tick(dt) { const p = into(game.hero.pos), home = homeAt(p.x, p.y, p.z), text = says.at(home, dt); if (text && !game.fight.fighting) mmo.note({ type: 'say', text: `“${text}”` }); if (p.y > 8.4 || Math.abs(p.x) > 5) says.left(); } };
  },
} satisfies Part;
