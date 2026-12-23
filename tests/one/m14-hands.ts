// Whoever plays mission 14: where he goes in the beats that are no fight, and who thinks for him in the others. For the test that goes through it
// (m14-through.test.ts), and for the walk by keys (tools/walks/m14.mjs), which brings this module into the page. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY, type Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { card } from '../../src/districts/white-wards/card';
import { AT, on } from '../../src/districts/white-wards/where';
import { HUSH } from '../../src/kit/hush';
import { rooms } from '../../src/kit/rooms/ward';
import type { LinFight } from '../../src/one/m14/lin';
import { WINDOWS, type Chase } from '../../src/one/m14/long';
import { ward } from '../../src/one/m14/night';
import { WARD, type Trail } from '../../src/one/m14/trail';
import { byKeys, type Now, type Plays } from './by-keys';
import type { Bare } from './m12-bare';
import { player, WHO, type Plays as Fences } from './m14-player';

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), V = (x: number, z: number, y = 0): Vec => ({ x, y, z });
const spot = (n: string): Vec => { const { at } = (card.spots as Readonly<Record<string, { at: Vec }>>)[n]; return V(at.x - AT.x, at.z - AT.z, at.y - AT.y); }, lane = (bay: number): Vec => { const [x, y, z] = on(bay, -1.2, 0.05, 2.3); return V(x, z, y); };
export const bayOf = (p: Vec): number => { let best = 0, d = Infinity; for (let b = 0; b <= 14; b++) { const q = lane(b), e = flat(p, q) + 2 * Math.abs(p.y - q.y); if (e < d) { d = e; best = b; } } return best; };
/** along the street of the ring, bay by bay, and at the end to the thing itself; out of a room by the way he came in */
const round = (g: Bare, to: Vec): Vec => { const p = g.hero.pos, a = bayOf(p), b = bayOf(to); return a === b ? (g.ways.path(p, to) ?? [to]).find((q) => flat(p, q) > 0.35) ?? to : Math.hypot(p.x, p.z) > 19.8 ? lane(a) : lane(a + Math.sign(b - a)); };
/** what he does in the beats that are no fight: where he goes, and by which way */
const goes: Record<string, (n: Now) => Vec | null> = {
  counters: ({ g, p }) => { const { asked } = p as unknown as { asked: Set<string> }, left = (['midwife', 'ward-sister', 'dentist'] as const).find((c) => !asked.has(c)); return left ? round(g, spot(left === 'ward-sister' ? 'sister' : left)) : null; },
  hound: ({ g, p }) => { const { chase } = p as unknown as { chase: Chase }, h = g.hero.pos; if (chase.state === 'runs' || chase.state === 'turns') return V(0, h.z - 3); const w = WINDOWS.reduce((a, b) => (Math.abs(b - h.z) < Math.abs(a - h.z) ? b : a)); return h.x < 1.4 && Math.abs(h.z - w) > 0.3 ? V(0, w) : V(4.4, w); },
  room: () => V(0, 1.9), round: ({ g }) => { const [x, y, z] = on(0, -1.7, 0.05, 1.5); return round(g, V(x, z, y)); }, bench: ({ g }) => round(g, spot('ward-door')), yes: ({ g }) => lane(Math.max(0, bayOf(g.hero.pos) - 1)),
};
export const aim14 = (n: Now): Vec | null => goes[n.id]?.(n) ?? null;
const bots = new WeakMap<Playing, Bot>();
export const hands14: Plays = {
  begins(n) {
    const { g, p, id, tries, hand } = n;
    if (id === 'lin') n.think = player({ rng: new Rng(20 + tries), w: (p as unknown as { lin: LinFight }).lin, hand, hero: g.hero, look: n.look, fight: g.fight, get t() { return n.t; } } as Fences, WHO.knows);
    if (id === 'hound' || id === 'round') bots.set(p, new Bot(g.fight, ORDINARY, `m14 ${id} ${tries}`, { ranged: false, hook: false }, hand));
    if (id === 'trail') { const { trail } = p as unknown as { trail: Trail }, own = rooms[0].bot(trail as never, g.hero, 'well'), { pad } = own; n.hand = pad as unknown as Hand; n.think = () => {
      const taken = trail.hush.watches.filter((w) => w !== trail.man).every((w) => !w.up); if (!taken || trail.hush.held) { pad.now -= 1 / 60; own.think(n.look as never); return; } const h = g.hero.pos; pad.release('sprint'); pad.move.x = pad.move.y = 0; if (trail.there && Math.abs(h.z - WARD.last.z) < 0.3) return;
      const edge = WARD.glass.z + WARD.glass.hz, left = HUSH.every - trail.hush.t; if (h.z > edge && h.z < edge + 0.3 && (left > 0.24 || left < 0.12)) return; pad.to(h, Math.abs(h.z - WARD.last.z) < 2 ? WARD.last.x : -2.6, WARD.last.z, n.look as never);
    }; }
  },
  acts(n) {
    const { g, p, id, hand, look } = n, h = g.hero.pos; hand.now += 1 / 60; if (n.think) { n.think(); return; }
    const hands = p.hands ?? 'all', { prompt } = p, press = prompt?.press, to = aim14(n), bot = bots.get(p), foes = g.fight.foes.some((f) => f.alive && !f.gone && f.st !== 'idle' && flat(f.pos, h) < 9 && Math.abs(f.pos.y - h.y) < 2.5), out = id !== 'hound' || (p as unknown as { chase: Chase }).chase.out;
    hand.move.x = hand.move.y = 0; for (const a of ['interact', 'attack'] as const) if (prompt?.hold && press === a) hand.press(a); else if (hand.isHeld(a)) hand.release(a);
    if (hands === 'all' && foes && out && bot) { hand.now -= 1 / 60; bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; }
    else if (press === 'interact' && !prompt?.hold && n.t - n.pressed > 0.4 && (id !== 'bags' || ward(g as never).t < 0.25)) { n.pressed = n.t; hand.tap('interact'); }
    else if (hands !== 'none' && to && flat(h, to) > 0.15 && !prompt?.hold) { look.yaw = Math.atan2(h.x - to.x, h.z - to.z); hand.move.y = 1; }
  },
};
/** in the page */
export const plays = () => byKeys(hands14);
