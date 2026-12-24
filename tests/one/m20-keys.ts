// Whoever plays mission 20 in the running city, by real key events: for its walk (tools/walks/both-hands.mjs), which brings this module into the page. He goes where he is led, in at the
// switch house's door and out again, fights the two seniors as an ordinary player does, and her by the water (tests/duel/both-bot.ts). No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { STAGES } from '../../src/duel/both';
import type { Foe } from '../../src/foes/foe';
import { STAIRS, TOP } from '../../src/one/m20/where';
import { BothBot } from '../duel/both-bot';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { door } from './m20-hands';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), bots = new WeakMap<object, Bot | BothBot>(), of = new WeakMap<object, Foe>();
/** the beats of one mission are played as one thing (src/zone/stories/beats.ts), so he looks for her each time anew */
const her = (n: Now): Foe | undefined => (n.p as { foe?: Foe }).foe ?? n.g.fight.foes.find((f) => f.alive && !!(f.mind as unknown as { phase?: string }).phase);
export const hands: Plays = {
  begins(n) { if (n.id === 'seniors') bots.set(n, new Bot(n.g.fight, ORDINARY, `m20 seniors ${n.tries}`, { ranged: false, hook: false }, n.hand)); },
  acts(n) {
    const { g, p, id, hand, look } = n, h = g.hero.pos, { to } = p as { to?: Vec | null }; hand.move.x = hand.move.y = 0;
    if (id in STAGES) { const foe = her(n); if (foe && of.get(n) !== foe) { of.set(n, foe); const b = new BothBot(g.fight, foe, 'person', `m20 ${id} ${n.tries}`, hand); b.home = { x: TOP.at.x, z: TOP.at.z }; bots.set(n, b); } }
    const bot = bots.get(n); if (bot && !to) { if (p.hands === 'none') return; bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; return; }
    hand.now += 1 / 60; if (p.prompt?.press === 'interact') { if (n.t - n.pressed > 0.4) { n.pressed = n.t; hand.tap('interact'); } return; } if (p.hands === 'none' || !to || flat(h, to) < 0.3) return;
    const a = id === 'paper' ? ((q: Vec): Vec => TOP.to(q.x, q.y, q.z))(door(TOP.from(h), TOP.from(to))) : to; look.yaw = Math.atan2(h.x - a.x, h.z - a.z); look.pitch = -0.1; hand.move.y = 1;
  },
};
/** for a walk: a point of the stair or of the roof in the city's metres, and which way the lens looks so that he runs along `turn` there */
export const spot = (at: 'stairs' | 'top', x: number, y: number, z: number, turn = 0): { at: Vec; yaw: number } => { const d = at === 'stairs' ? STAIRS : TOP; return { at: d.to(x, y, z), yaw: turn + d.out + Math.PI }; };
interface City { visit: { quests: { step(id: string): { id: string } | null }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: Playing | null }
/** it is over for now when her last tenth is left: the step after the duel is not made */
const where: Where = () => { const { one } = window as unknown as { one: City }, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m20 ?? '', over = visit.quests.step('m20')?.id === 'zhen'; return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page (tools/zone/mission-kit.mjs asks for `plays`) */ export const plays = () => byKeys(hands, where);
