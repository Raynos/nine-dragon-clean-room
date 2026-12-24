// Whoever plays mission 20 in the running city, by real key events: for its walk (tools/walks/both-hands.mjs), which brings this module into the page. He goes where he is led, in at the
// switch house's door and out again, fights the two seniors as an ordinary player does, and her by the water (tests/duel/both-bot.ts). What he does with her at the end the walk
// has left in the tab: sessionStorage 'm20 way', cut, turn or hand. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { STAGES } from '../../src/duel/both';
import type { Foe } from '../../src/foes/foe';
import type { Tags } from '../../src/one/m20/tags';
import { STAIRS, TOP } from '../../src/one/m20/where';
import { ROOF } from '../../src/one/roof/roof';
import { BothBot } from '../duel/both-bot';
import { fingers } from './by-fingers';
import { byKeys, itself, type Now, type Plays, type Where } from './by-keys';

const { house: H } = ROOF;
/** in at the door, or out of it, by its middle */
function door(p: Vec, to: Vec): Vec { const x = H.x0 + 0.1, isIn = p.x > x, goes = to.x > x; if (isIn === goes) return to; const z = H.door.z, out = { x: H.x0 - 0.8, y: 0, z }, inner = { x: H.x0 + 0.9, y: 0, z }; if (Math.abs(p.z - z) > 0.3) return isIn ? inner : out; return isIn ? out : inner; }
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), bots = new WeakMap<object, Bot | BothBot>(), of = new WeakMap<object, Foe>();
/** the beats of one mission are played as one thing (src/zone/stories/beats.ts), so he looks for her each time anew */
const her = (n: Now): Foe | undefined => (n.p as { foe?: Foe }).foe ?? n.g.fight.foes.find((f) => f.alive && !!(f.mind as unknown as { phase?: string }).phase);
const WAYS = { cut: 'Digit1', turn: 'Digit2', hand: 'Digit3' } as const, way = (): keyof typeof WAYS => (sessionStorage.getItem('m20 way') as keyof typeof WAYS | null) ?? 'cut';
/** a key that he keeps down, for the buttons that are held (by-keys.ts knows taps). On glass it is a finger on the button itself: `sign` says the how many-th of those that hang there, without it it is the box */
let glass: ReturnType<typeof fingers> | null | undefined; const down = new Set<string>(), holds = (code: string, on: boolean, sign?: number): void => {
  if (on === down.has(code)) return; if (on) down.add(code); else down.delete(code); if (glass === undefined) glass = matchMedia('(pointer: coarse)').matches ? fingers() : null;
  if (!glass) window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); else if (sign !== undefined || !on) glass.puts(`the sign for ${code}`, document.querySelectorAll('.m20-tags button')[sign ?? 0], on); if (glass && sign === undefined) glass.sends(code, on);
}, free = (): void => { for (const c of [...down]) holds(c, false); };
/** what hangs over the picture to be held, as long as it does */ const hangs = (n: Now): boolean => !!itself<{ tags: Tags | null }>(n).tags?.tags.length;
/** the end, beat by beat. True: there is nothing else for him to do in it */
function ends(n: Now): boolean {
  const { id, p, t, hand } = n;
  if (id === 'clash') { if ((p as { asks?: unknown }).asks && t - n.pressed > 0.5) { n.pressed = t; hand.tap('attack'); } return true; }
  if (id === 'choice') { const there = hangs(n); holds(WAYS[way()], there && t > 1.5, Object.keys(WAYS).indexOf(way())); return there; }
  /* (he lets go once, after it has touched: it goes back up, and he begins again) */ if (id === 'lever') { const on = hangs(n) && t > 1 && !(t > 3.4 && t < 4.6); holds('KeyE', on, 0); holds('KeyC', on && way() !== 'hand', 1); return true; }
  if (id === 'last' && p.prompt?.hold) { holds('KeyE', true); return true; } if (id === 'evening' || id === 'last') { holds('KeyE', false); if (p.use?.() && t - n.pressed > 0.6) { n.pressed = t; hand.tap('interact'); return true; } } return id === 'deed' || id === 'answers';
}
export const hands: Plays = {
  begins(n) { free(); if (n.id === 'seniors') bots.set(n, new Bot(n.g.fight, ORDINARY, `m20 seniors ${n.tries}`, { ranged: false, hook: false }, n.hand)); },
  acts(n) {
    const { g, p, id, hand, look } = n, h = g.hero.pos, { to } = p as { to?: Vec | null }; hand.move.x = hand.move.y = 0; if (ends(n)) { hand.now += 1 / 60; return; }
    if (id in STAGES) { const foe = her(n); if (foe && of.get(n) !== foe) { of.set(n, foe); const b = new BothBot(g.fight, foe, 'person', `m20 ${id} ${n.tries}`, hand); b.home = { x: TOP.at.x, z: TOP.at.z }; bots.set(n, b); } }
    const bot = bots.get(n); if (bot && !to) { if (p.hands === 'none') return; bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; return; }
    hand.now += 1 / 60; if (p.prompt?.press === 'interact') { if (n.t - n.pressed > 0.4) { n.pressed = n.t; hand.tap('interact'); } return; } if (p.hands === 'none' || !to || flat(h, to) < 0.3) return;
    const a = id === 'paper' ? ((q: Vec): Vec => TOP.to(q.x, q.y, q.z))(door(TOP.from(h), TOP.from(to))) : to; look.yaw = Math.atan2(h.x - a.x, h.z - a.z); look.pitch = -0.1; hand.move.y = 1;
  },
};
/** for a walk: a point of the stair or of the roof in the city's metres, and which way the lens looks so that he runs along `turn` there */
export const spot = (at: 'stairs' | 'top', x: number, y: number, z: number, turn = 0): { at: Vec; yaw: number } => { const d = at === 'stairs' ? STAIRS : TOP; return { at: d.to(x, y, z), yaw: turn + d.out + Math.PI }; };
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: Playing | null }
const where: Where = () => { const { one } = window as unknown as { one: City }, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m20 ?? '', over = visit.quests.done('m20'); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page (tools/zone/mission-kit.mjs asks for `plays`) */ export const plays = () => byKeys(hands, where);
