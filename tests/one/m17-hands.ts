// Whoever plays mission 17: how he goes from rib to rib past the red lines, dances with Miss Kwan, plants his feet on the footbridge, and meets General Mok. For the
// test that goes through it (m17-through.test.ts), and for a walk by keys (tools/walks/m17.mjs), which brings this module into the page. No test is in here.
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { Dance } from '../../src/one/m17/kwan';
import { CLOUD, hidden, LINES, lineAt } from '../../src/one/m17/ledge';
import type { MokFight } from '../../src/one/m17/mok';
import type { Rank } from '../../src/one/m17/rank';
import { byKeys, type Now, type Plays } from './by-keys';
import { dancer, DANCERS } from './m17-dancer';
import { swordsman, WHO } from './m17-swordsman';

const DT = 1 / 60;
export type Of17 = Playing & { dance?: Dance; rank?: Rank; mok?: MokFight; to?: Vec | null };
/** towards a place; near it he stands still */
const go = (n: Now, x: number, z: number): void => { const h = n.g.hero.pos, d = Math.hypot(x - h.x, z - h.z); n.look.yaw = Math.atan2(h.x - x, h.z - z); n.hand.move.y = d > 0.15 ? Math.min(1, d) : 0; };
export const hands17: Plays = {
  begins(n) {
    const { g, hand, id, tries } = n, p = n.p as Of17; let down = -1, x = 0;
    if (p.dance) { const does = dancer(p.dance, DANCERS.knows, 40 + tries); n.think = () => { const s = does(DT); if (s.parry) hand.tap('parry'); if (s.light) hand.tap('attack'); x = s.x; hand.move.x = x; }; }
    else if (p.mok) { const does = swordsman({ rng: new Rng(9 + tries), w: p.mok, hand, hero: g.hero, look: n.look, fight: g.fight, get t() { return n.t; } } as never, WHO.knows); n.think = does; }
    else if (p.rank) { const r = p.rank; n.think = () => { const a = r.foe.act, h = g.hero.pos, f = r.foe.pos; if (r.state === 'over') { if (hand.isHeld('parry')) hand.release('parry'); if (p.to) go(n, p.to.x, p.to.z); return; } n.look.yaw = Math.atan2(h.x - f.x, h.z - f.z); if (a && !a.hit && down < 0 && a.tell.strikeAt - g.fight.time < 0.12) { hand.press('parry'); down = n.t; } if (down >= 0 && n.t - down > 0.7) { hand.release('parry'); down = -1; } }; }
    else if (id === 'cloud') n.think = () => {
      const h = g.hero.pos, { z } = h, at = -1.25; if (p.use?.()) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap('interact'); } return; }
      const ahead = LINES.all.findIndex((l) => z > l.z[1] - 1 && z < l.z[0] + 1.6); if (ahead >= 0) { const now = lineAt(ahead, CLOUD.t), soon = lineAt(ahead, CLOUD.t + 0.4); if (Math.abs(now - z) < 1.6 && now < z + 0.3 && hidden({ ...h, x: -1.2 })) return; if (now < z && z - now < 1.8 && soon > now) { go(n, at, z + 2); return; } } go(n, at, z - 3);
    };
  },
  acts(n) {
    const { hand, g } = n, p = n.p as Of17, use = p.use?.(), { to } = p; hand.now += DT; hand.move.x = hand.move.y = 0; if (n.think) { n.think(); return; } if (p.hands === 'none') return;
    if (use) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap('interact'); } } else if (to) go(n, to.x, to.z); void g;
  },
};
/** in the page */
export const plays = () => byKeys(hands17);
