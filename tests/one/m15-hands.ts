// Whoever plays mission 15: where he goes and jumps, and who thinks for him on the planks and in the dining room. For the test that goes through it
// (m15-through.test.ts), and for the walk by keys (tools/walks/m15.mjs), which brings this module into the page. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { PALACE } from '../../src/one/m15/palace';
import type { SzeFight } from '../../src/one/m15/sze';
import { BOARDS } from '../../src/one/m15/under';
import { byKeys, type Now, type Plays } from './by-keys';
import { player, WHO } from './m15-player';

const V = (x: number, z: number, y = 0): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), { hatch, kitchen, ledge, seat } = PALACE;
/** where he goes in the beats that are no fight */
const goes: Record<string, (n: Now) => Vec | null> = {
  square: () => V(0, 1), path: () => V(0.75, 0), under: ({ g }) => V(0.7, g.hero.pos.z - 2), anchor: ({ p }) => (p as unknown as { tail(): Vec }).tail(),
  supper: ({ g, p }) => (p.prompt?.text === 'Click' ? null : g.hero.pos.z > -7 ? V(1.8, -7.6) : seat),
  out: ({ g }) => { const { z } = g.hero.pos; return V(z > kitchen.far ? hatch.x : ledge.x1 - 0.6, z - 2); },
};
/** over the gaps in the boards, and off the end of the ledge */
const jumps = ({ id, g }: Now): boolean => { const { z } = g.hero.pos; return id === 'under' ? BOARDS.some(([, e]) => z - e < 0.75 && z - e > 0) : id === 'out' && z < ledge.end + 1.2; };
const bots = new WeakMap<Playing, Bot>();
export const hands15: Plays = {
  begins(n) {
    const { id, g, p, hand, tries } = n;
    if (id === 'sze') n.think = player({ w: (p as unknown as { sze: SzeFight }).sze, hand, hero: g.hero, look: n.look, rng: new Rng(11 + tries), fight: g.fight, get t() { return n.t; } }, WHO.knows);
    if (id === 'dining-room') bots.set(p, new Bot(g.fight, ORDINARY, `m15 ${tries}`, { ranged: false, hook: false }, hand));
  },
  acts(n) {
    const { g, p, id, hand, look } = n, { hero } = g, h = hero.pos, hands = p.hands ?? 'all', { prompt } = p, aim = goes[id]?.(n) ?? null, bot = bots.get(p); hand.now += 1 / 60; if (n.think && hands === 'all') { n.think(); return; }
    hand.move.x = hand.move.y = 0; if (prompt?.hold && prompt.press === 'interact') hand.press('interact'); else if (hand.isHeld('interact')) hand.release('interact');
    if (bot && hands === 'all') { hand.now -= 1 / 60; bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; }
    else if (prompt?.press === 'interact' && !prompt.hold && n.t - n.pressed > 0.4) { n.pressed = n.t; hand.tap('interact'); }
    else if (hands !== 'none' && aim && flat(h, aim) > 0.15 && !prompt?.hold) { look.yaw = Math.atan2(h.x - aim.x, h.z - aim.z); hand.move.y = 1; if (hero.grounded && jumps(n)) hand.press('jump'); else if (hero.vel.y < 0 && hand.isHeld('jump')) hand.release('jump'); }
  },
};
/** in the page */
export const plays = () => byKeys(hands15);
