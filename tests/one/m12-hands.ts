// Whoever plays missions 12 and 13 in the running page, by real key events: for the walks tools/walks/the-first-station.mjs and m13.mjs, which bring this module into it. He thinks
// as in the tests that go through them (m12-player.ts, m13-player.ts): goes where he is led, presses what is offered, holds what is to be held. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { YipFight } from '../../src/one/m12/yip';
import type { Nine } from '../../src/one/m13/falls';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import type { Bare } from './m12-bare';
import { player, WHO, type Plays as Yips } from './m12-player';
import { climber, flier, round, type Way } from './m13-player';

const DT = 1 / 60, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** the game as he has it, with his own hands and his own look in place of the page's */
export const mine = (n: Now): Bare => new Proxy(n.g, { get: (g, k) => (k === 'hand' ? n.hand : k === 'cam' ? n.look : Reflect.get(g, k, g)) });
const ways = new WeakMap<Now, { path: Vec[]; looked: number; /** where he stood last, since when, and until when he goes straight */ at: Vec; since: number; straight: number }>();
/** he goes to the mark by the ground's own ways, presses what is offered, and holds what is to be held */
export function plain(n: Now, /** whoever has not come on for a while goes straight there, and leaps: the ground's ways can end where he stands */ frees = false): void {
  const { g, p, hand } = n, h = g.hero.pos, { prompt } = p, to = (p as { to?: Vec | null }).to, tap = (a: 'interact' | 'jump'): void => { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap(a); } }; hand.now += DT; hand.move.x = hand.move.y = 0;
  if (prompt?.hold) { if (!hand.isHeld('interact')) hand.press('interact'); return; } if (hand.isHeld('interact')) hand.release('interact'); if (prompt?.press === 'jump') tap('jump'); if (p.use?.()) { tap('interact'); return; } if (p.hands === 'none' || !to) return;
  let w = ways.get(n); if (!w) ways.set(n, (w = { path: [], looked: -9, at: { ...h }, since: n.t, straight: -9 }));
  if (!frees || flat(h, w.at) > 0.4) { w.at = { ...h }; w.since = n.t; } else if (n.t - w.since > 1.5 && flat(h, to) > 1) { w.straight = n.t + 1.6; w.since = n.t; hand.tap('jump'); } if (n.t < w.straight) { n.look.yaw = Math.atan2(h.x - to.x, h.z - to.z); hand.move.y = 1; return; }
  if (n.t - w.looked > 1) { w.looked = n.t; w.path = [...(g.ways?.path(h, to) ?? [to])]; } while (w.path.length > 1 && flat(h, w.path[0]!) < 0.45) w.path.shift();
  const a = w.path[0] ?? to; if (flat(h, a) > 0.15) { n.look.yaw = Math.atan2(h.x - a.x, h.z - a.z); hand.move.y = 1; }
}
/** where one swings a sword, a bot does it, and what he wants goes out as keys */
export const fights = (n: Now, seed: string): (() => void) => { const bot = new Bot(n.g.fight, undefined, `${seed} ${n.tries}`, { hook: false, ranged: false }); n.hand = bot.hand as Now['hand']; return () => { bot.think(); n.look.yaw = bot.look.yaw; n.look.pitch = bot.look.pitch; }; };

export const hands12: Plays = {
  begins(n) { const w = (n.p as Playing & { fight?: YipFight }).fight; if (w) n.think = player({ rng: new Rng(20 + n.tries), w, hand: n.hand, hero: n.g.hero, look: n.look, fight: n.g.fight, get t() { return n.t; } } as Yips, WHO.knows); },
  acts(n) { if (n.think && n.p.hands !== 'none') { n.hand.now += DT; n.think(); } else plain(n); },
};
export const hands13: Plays = {
  begins(n) {
    const { id, p } = n, g = mine(n);
    if (id === 'climb') { const up = climber(g, { ...p, use: () => null } as Playing); n.think = () => { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; if (p.use?.()) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; n.hand.tap('interact'); } return; } up(n.t); }; }
    if (id === 'glide') { const down = flier(g, p as Way, true); n.think = () => { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; down(); }; }
    if (id === 'shaft' || id === 'beam') { const blow = fights(n, `m13 ${id}`), { nine } = p as { nine?: Nine }; n.think = () => { const wall = nine && nine.up.length === 1 && nine.up[0] === nine.men[8] ? nine.up[0] : null; if (wall) round(mine(n), wall, n.hand, n.t); else blow(); }; }
  },
  acts(n) { if (n.think && n.p.hands !== 'none') n.think(); else plain(n); },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } } }
/** (mission 12 plays inside the city) */ const where: Where = () => { const { visit } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m12 ?? '', over = visit.quests.done('m12'); return { id, on: !!id && !over, over }; };
/** in the page: mission 12 in the city, and mission 13 on its own page */
export const plays12 = () => byKeys(hands12, where), plays = () => byKeys(hands13);
