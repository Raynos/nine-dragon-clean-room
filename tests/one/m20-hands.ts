// Whoever plays mission 20: how he goes up the stair, in at the switch-house door and out again, and fights the two seniors. For the test that goes through it
// (m20-through.test.ts), and for a walk by keys, which brings this module into the page. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { STAGES } from '../../src/duel/both';
import type { Foe } from '../../src/foes/foe';
import { BothBot } from '../duel/both-bot';
import { ROOF } from '../../src/one/roof/roof';
import { byKeys, type Now, type Plays } from './by-keys';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), { house: H } = ROOF, bots = new WeakMap<Playing, Bot | BothBot>();
/** in at the door, or out of it, by its middle */
export function door(p: Vec, to: Vec): Vec { const x = H.x0 + 0.1, isIn = p.x > x, goes = to.x > x; if (isIn === goes) return to; const z = H.door.z, out = { x: H.x0 - 0.8, y: 0, z }, inner = { x: H.x0 + 0.9, y: 0, z }; if (Math.abs(p.z - z) > 0.3) return isIn ? inner : out; return isIn ? out : inner; }
export const hands20: Plays = {
  begins(n) { if (n.id === 'seniors') bots.set(n.p, new Bot(n.g.fight, ORDINARY, `m20 seniors ${n.tries}`, { ranged: false, hook: false }, n.hand)); const { foe } = n.p as { foe?: Foe }; if (n.id in STAGES && foe) bots.set(n.p, new BothBot(n.g.fight, foe, 'person', `m20 ${n.id} ${n.tries}`, n.hand)); },
  acts(n) {
    const { g, p, id, hand, look } = n, h = g.hero.pos, bot = bots.get(p), { to } = p as { to?: Vec | null }; hand.move.x = hand.move.y = 0; if (bot && !to) { bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; return; }
    hand.now += 1 / 60; if (p.prompt?.press === 'interact') { if (n.t - n.pressed > 0.4) { n.pressed = n.t; hand.tap('interact'); } return; } if (p.hands === 'none' || !to || flat(h, to) < 0.3) return; const a = id === 'paper' ? door(h, to) : to; look.yaw = Math.atan2(h.x - a.x, h.z - a.z); hand.move.y = 1;
  },
};
export const plays = (): ReturnType<typeof byKeys> => byKeys(hands20);
