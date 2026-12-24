// Whoever plays mission 15 in the running city: where he goes and jumps, and who thinks for him on the planks and in the dining room. For the walk by keys
// (tools/walks/supper.mjs), which brings this module into the page. He sees each place in its own metres. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { PALACE } from '../../src/one/m15/palace';
import type { SzeFight } from '../../src/one/m15/sze';
import { UNDER } from '../../src/one/m15/under';
import { ANCHOR_AT, CITY, LEDGE_AT, PALACE_AT, PATH_AT, SQUARE_AT } from '../../src/one/m15/where';
import type { Doorway } from '../../src/one/m3/where';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { player, WHO } from './m15-player';

const V = (x: number, z: number, y = 0): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), { hatch, ledge, seat } = PALACE;
type Of15 = Playing & { sze?: SzeFight; tail?(): Vec };
/** where each beat plays: he thinks in its metres */ const AT: Record<string, Doorway> = { square: SQUARE_AT, path: PATH_AT, sze: PATH_AT, rope: PATH_AT, under: CITY, anchor: ANCHOR_AT, supper: PALACE_AT, table: PALACE_AT, chopsticks: PALACE_AT, 'dining-room': PALACE_AT, kitchen: PALACE_AT, ledge: LEDGE_AT };
/** where he goes in the beats that are no fight; `h`: where he is */
const goes: Record<string, (p: Of15, h: Vec) => Vec | null> = {
  square: () => V(0, 1), path: () => V(0.75, 0), under: () => V(UNDER.to.x, UNDER.to.z + 1), anchor: (p) => p.tail?.() ?? null, supper: (p, h) => (p.prompt?.text === 'Click' ? null : h.z > -7 ? V(1.8, -7.6) : seat),
  kitchen: (_p, h) => V(hatch.x, h.z - 2), ledge: (_p, h) => V(ledge.x1 - 0.6, h.z - 2),
};
const bots = new WeakMap<Playing, Bot>();
/** (the beat is named before it stands there) */
const when = (n: Now, make: () => () => void): (() => void) => { let does: (() => void) | null = null; return () => { if (!does && !(n.p as Of15).sze) return; (does ??= make())(); }; };
export const hands15: Plays = {
  begins(n) {
    const { id, g, hand, tries } = n;
    if (id === 'sze') n.think = when(n, () => { const own = PATH_AT, hero = { get pos() { return own.from(g.hero.pos); }, get grounded() { return g.hero.grounded; } }; return player({ w: (n.p as Of15).sze!, hand, hero, look: n.look, rng: new Rng(11 + tries), fight: g.fight, get t() { return n.t; } }, WHO.knows); });
  },
  acts(n) {
    const { g, id, hand, look } = n, p = n.p as Of15, { hero } = g, door = AT[id] ?? CITY, h = door.from(hero.pos), hands = p.hands ?? 'all', { prompt } = p, aim = goes[id]?.(p, h) ?? null; hand.now += 1 / 60; if (n.think && hands === 'all') { n.think(); return; }
    hand.move.x = hand.move.y = 0; if (prompt?.hold && prompt.press === 'interact') hand.press('interact'); else if (hand.isHeld('interact')) hand.release('interact');
    if (id === 'dining-room' && hands === 'all') { let bot = bots.get(n.p); if (!bot) bots.set(n.p, (bot = new Bot(g.fight, ORDINARY, `m15 ${n.tries}`, { ranged: false, hook: false }, hand))); hand.now -= 1 / 60; bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; }
    else if (prompt?.press === 'interact' && !prompt.hold && n.t - n.pressed > 0.4) { n.pressed = n.t; hand.tap('interact'); }
    else if (hands !== 'none' && aim && flat(h, aim) > 0.15 && !prompt?.hold) { look.yaw = Math.atan2(h.x - aim.x, h.z - aim.z) + door.out; look.pitch = 0; hand.move.y = 1; if (hero.grounded && id === 'ledge' && h.z < ledge.end + 1.2) hand.press('jump'); else if (hero.vel.y < 0 && hand.isHeld('jump')) hand.release('jump'); }
  },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m15 ?? '', amid = visit.file.mine.live.get('beat')?.at['m15 amid'], over = visit.quests.done('m15'); return { id, on: !!id && !!amid && !over && !!one.playing, over }; };
/** in the page */
export const plays = () => byKeys(hands15, where);
