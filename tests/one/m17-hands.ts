// Whoever plays mission 17 in the running city: how he goes from rib to rib past the red lines, dances with Miss Kwan, plants his feet on the footbridge, and meets General Mok. For the
// walk by keys (tools/walks/the-cut.mjs), which brings this module into the page. The ledge he sees in its own metres. No test is in here.
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { Dance } from '../../src/one/m17/kwan';
import { hidden, LINES, lineAt } from '../../src/one/m17/ledge';
import type { MokFight } from '../../src/one/m17/mok';
import type { Rank } from '../../src/one/m17/rank';
import { LEDGE_AT } from '../../src/one/m17/where';
import { byKeys, itself, type Now, type Plays, type Where } from './by-keys';
import { dancer, DANCERS } from './m17-dancer';
import { swordsman, WHO } from './m17-swordsman';

const DT = 1 / 60;
export type Of17 = Playing & { fight?: { dance?: Dance; rank?: Rank; mok?: MokFight }; to?: Vec | null };
/** (the beat is named before it stands there) */
const when = (n: Now, make: () => () => void): (() => void) => { let does: (() => void) | null = null; return () => { if (!does && !(n.p as Of17).fight) return; (does ??= make())(); }; };
/** towards a place; near it he stands still */
const go = (n: Now, x: number, z: number, h: Vec = n.g.hero.pos): void => { const d = Math.hypot(x - h.x, z - h.z); n.look.yaw = Math.atan2(h.x - x, h.z - z); n.hand.move.y = d > 0.15 ? Math.min(1, d) : 0; };
let as: 'knows' | 'fresh' | 'clumsy' = 'knows', luck = 0;
export const hands17: Plays = {
  begins(n) {
    const { g, hand, id, tries } = n; let down = -1, x = 0;
    if (['hold', 'figure', 'chorus'].includes(id)) n.think = when(n, () => { const d = (n.p as Of17).fight!.dance!, does = dancer(d, DANCERS[as], 40 + luck + tries); let was = d.at; /* (by the music, however many pictures the page draws) */ return () => { const s = does(Math.max(0, d.at - was) * d.beat); was = d.at; if (s.parry) hand.tap('parry'); if (s.light) hand.tap('attack'); x = s.x; hand.move.x = x; }; });
    else if (['cut', 'draw', 'hers'].includes(id)) n.think = when(n, () => swordsman({ rng: new Rng(9 + luck + tries), w: (n.p as Of17).fight!.mok!, hand, hero: g.hero, look: n.look, fight: g.fight, get t() { return n.t; } } as never, WHO[as]));
    else if (id === 'footbridge') n.think = when(n, () => { const r = (n.p as Of17).fight!.rank!; return () => { const a = r.foe.act, h = g.hero.pos, f = r.foe.pos; if (r.state === 'over') { if (hand.isHeld('parry')) hand.release('parry'); /* (the bridge bends) */ if ((n.p as Of17).to) { const q = r.o.at(r.along(g.hero.pos) + 1.5).at; go(n, q.x, q.z); } return; } n.look.yaw = Math.atan2(h.x - f.x, h.z - f.z); if (a && !a.hit && down < 0 && a.tell.strikeAt - g.fight.time < 0.12) { hand.press('parry'); down = n.t; } if (down >= 0 && n.t - down > 0.7) { hand.release('parry'); down = -1; } }; });
    else if (id === 'cloud') n.think = () => {
      const h = LEDGE_AT.from(g.hero.pos), { z } = h, at = -1.25; if ((n.p as Of17).use?.()) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap('interact'); } return; }
      const ahead = LINES.all.findIndex((l) => z > l.z[1] - 1 && z < l.z[0] + 1.6); if (ahead >= 0) { const { swept = 0 } = itself<{ swept: number }>(n), now = lineAt(ahead, swept), soon = lineAt(ahead, swept + 0.4); if (Math.abs(now - z) < 1.6 && now < z + 0.3 && hidden({ ...h, x: -1.2 })) return; if (now < z && z - now < 1.8 && soon > now) { go(n, at, z + 2, h); return; } } go(n, at, z - 3, h);
    };
  },
  acts(n) {
    const { hand, g } = n, p = n.p as Of17, use = p.use?.(), { to } = p; hand.now += DT; hand.move.x = hand.move.y = 0; if (n.think) { n.think(); return; } if (p.hands === 'none') return;
    if (use) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap('interact'); } } else if (to) go(n, to.x, to.z); void g;
  },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m17 ?? '', over = visit.quests.done('m17'); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page */
/** `who`: how good he is (m17-dancer.ts and m17-swordsman.ts, by the same names); `seed`: another go of the same man */
export const plays = (who: typeof as = 'knows', seed = 0) => { as = who; luck = seed; return byKeys(hands17, where); };
