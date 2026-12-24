// Whoever plays mission 12 in the running page, by real key events: for the walk tools/walks/the-first-station.mjs, which brings this module into it. He thinks
// as in the tests that go through it (m12-player.ts): goes where he is led, presses what is offered, holds what is to be held. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { YipFight } from '../../src/one/m12/yip';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import type { Bare } from './m12-bare';
import { player, WHO, type Plays as Yips } from './m12-player';

const DT = 1 / 60, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** the game as he has it, with his own hands and his own look in place of the page's */
export const mine = (n: Now): Bare => new Proxy(n.g, { get: (g, k) => (k === 'hand' ? n.hand : k === 'cam' ? n.look : Reflect.get(g, k, g)) });
const ways = new WeakMap<Now, { path: Vec[]; looked: number; /** where he stood last, since when, and until when he goes straight */ at: Vec; since: number; straight: number; /** the same in the city, and until when he goes by its floors */ held: Vec; from: number; round: number; /** and where he was some seconds ago */ saw: Vec & { t: number }; /** how often he has gone aside, until when he does, and where he has been held since when */ tries: number; aside: number; from0: Vec; stood: number }>();
interface Floors { path(a: Vec, b: Vec): Vec[] | null; far?: Floors | null }
/** he goes to the mark by the ground's own ways, presses what is offered, and holds what is to be held */
export function plain(n: Now, /** whoever has not come on for a while goes straight there, and leaps: the ground's ways can end where he stands */ frees = false): void {
  const { g, p, hand } = n, h = g.hero.pos, { prompt } = p, to = (p as { to?: Vec | null }).to, tap = (a: 'interact' | 'jump'): void => { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap(a); } }; hand.now += DT; hand.move.x = hand.move.y = 0;
  if (prompt?.hold) { if (!hand.isHeld('interact')) hand.press('interact'); return; } if (hand.isHeld('interact')) hand.release('interact'); if (prompt?.press === 'jump') tap('jump'); if (p.use?.()) { tap('interact'); return; } if (p.hands === 'none' || !to) return;
  let w = ways.get(n); if (!w) ways.set(n, (w = { path: [], looked: -9, at: { ...h }, since: n.t, straight: -9, held: { ...h }, from: n.t, round: -9, saw: { ...h, t: n.t }, tries: 0, aside: -9, from0: { ...h }, stood: n.t }));
  // (and whoever runs about on one spot is held too: at the foot of the hall's stair straight on led up the last flight, there the mark was its foot again, and so for 150 s. 24 December 2026)
  if (n.t - w.saw.t > 8) { if (!g.ways && flat(h, w.saw) < 4 && flat(h, to) > 1) w.round = n.t + 20; w.saw = { ...h, t: n.t }; }
  // (and whom neither the floors nor a leap have helped for 10 s goes aside, now to the right and now to the left, as far as there is ground, and then straight on. Two stalls of mission 19's market
  // leave 0.65 m between them, he is 0.64 m wide, the floors call that a way, and he stood before it for 200 s with 4 m of open ground beside him. 24 December 2026)
  const side = w.tries % 2 ? -1 : 1, yaw = Math.atan2(h.x - to.x, h.z - to.z) + (side * Math.PI) / 2, { phys } = g.fight as Partial<typeof g.fight>; if (n.t < w.aside && phys && !phys.cast(h.x - Math.sin(yaw), h.y + 0.6, h.z - Math.cos(yaw), 0, -1, 0, 1.6)) w.aside = -9;
  if (n.t < w.aside) { n.look.yaw = yaw; hand.move.y = 1; w.held = { ...h }; w.from = n.t; w.at = { ...h }; w.since = n.t; w.round = -9; w.path = [to]; w.looked = n.t; return; }
  if (flat(h, w.from0) > 1.5) { w.from0 = { ...h }; w.stood = n.t; if (flat(h, to) < 1) w.tries = 0; } else if (!g.ways && n.t - w.stood > 10 && flat(h, to) > 1) { w.tries++; w.aside = n.t + 0.7 * Math.min(w.tries, 3); w.stood = w.aside; }
  if (!frees || flat(h, w.at) > 0.4) { w.at = { ...h }; w.since = n.t; } else if (n.t - w.since > 1.5 && flat(h, to) > 1) { w.straight = n.t + 1.6; w.since = n.t; hand.tap('jump'); } if (n.t < w.straight) { n.look.yaw = Math.atan2(h.x - to.x, h.z - to.z); hand.move.y = 1; return; }
  // (in the city a place has no ways of its own, and he went straight: into the Foundry's wall, when he came to mission 10 on foot from the other side. Who is held goes by the city's floors)
  if (flat(h, w.held) > 0.4) { w.held = { ...h }; w.from = n.t; } else if (!g.ways && n.t - w.from > 2 && flat(h, to) > 1) { w.round = n.t + 20; w.from = n.t; } const floors = g.fight.nav as unknown as Floors, by = g.ways ?? (n.t < w.round ? (floors.far ?? floors) : null);
  if (n.t - w.looked > 1) { w.looked = n.t; w.path = [...(by?.path(h, to) ?? [to])]; } while (w.path.length > 1 && flat(h, w.path[0]!) < 0.45) w.path.shift();
  const a = w.path[0] ?? to; if (flat(h, a) > 0.15) { n.look.yaw = Math.atan2(h.x - a.x, h.z - a.z); hand.move.y = 1; }
}
/** where one swings a sword, a bot does it, and what he wants goes out as keys */
export const fights = (n: Now, seed: string): (() => void) => { const bot = new Bot(n.g.fight, undefined, `${seed} ${n.tries}`, { hook: false, ranged: false }); n.hand = bot.hand as Now['hand']; return () => { bot.think(); n.look.yaw = bot.look.yaw; n.look.pitch = bot.look.pitch; }; };

export const hands12: Plays = {
  begins(n) { const w = (n.p as Playing & { fight?: YipFight }).fight; if (w) n.think = player({ rng: new Rng(20 + n.tries), w, hand: n.hand, hero: n.g.hero, look: n.look, fight: n.g.fight, get t() { return n.t; } } as Yips, WHO.knows); },
  acts(n) { if (n.think && n.p.hands !== 'none') { n.hand.now += DT; n.think(); } else plain(n); },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } } }
/** (mission 12 plays inside the city) */ const where: Where = () => { const { visit } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m12 ?? '', over = visit.quests.done('m12'); return { id, on: !!id && !over, over }; };
/** in the page */
export const plays12 = () => byKeys(hands12, where);
