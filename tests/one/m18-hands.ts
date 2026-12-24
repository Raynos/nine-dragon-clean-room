// Whoever plays mission 18: how he goes round a landing, climbs the crates, catches the counterweight, lets men down, and fights Zhen. For the test that goes
// through it (m18-through.test.ts), and for a walk by keys, which brings this module into the page. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY, type Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { DuelBot } from '../../src/duel/bots';
import type { OneOnOne } from '../../src/duel/one';
import type { Hush } from '../../src/kit/hush';
import type { Soft } from '../../src/kit/soft';
import { CLIMB } from '../../src/one/m18/climb';
import { Doorway } from '../../src/one/m3/where';
import { standsAt } from '../../src/one/m18/front';
import { at, beside, degOf, DOOR, doorAt, lies, RING, rOf, up } from '../../src/one/m18/where';
import type { Rules } from '../../src/one/stories/city/quiet';
import { byKeys, type Now, type Plays } from './by-keys';
import type { Bare } from './m12-bare';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** towards `to` round the landing: a few degrees at a time, and through a door by its middle */
export function round(p: Vec, to: Vec): Vec {
  const a = degOf(p), b = degOf(to), out = (q: Vec): boolean => rOf(q) > RING.wall - 0.1, door = (d: number): number => doorAt(Math.max(1, Math.min(DOOR.many, Math.round((d - DOOR.first) / DOOR.step) + 1)));
  if (out(p) && !(out(to) && door(a) === door(b))) return flat(p, beside(door(a), 0, 0.5)) > 0.4 && rOf(p) > RING.wall + 0.7 ? beside(door(a), 0, 0.5) : beside(door(a), 0, -0.8); if (out(to) && !out(p)) { const m = beside(door(b), 0, -0.8); return flat(p, m) > 0.45 && rOf(p) < RING.wall - 0.4 ? round(p, m) : beside(door(b), 0, 0.6); }
  return Math.abs(a - b) > 5 ? at(a + Math.sign(b - a) * 4, RING.mid) : to;
}
const LANDINGS = ['climb', 'lift', 'door-talk', 'knock', 'next'], bots = new WeakMap<Now, Bot>(), gives = new WeakMap<Now, { up: number; t: number }>(), HERE = new Doorway();
/** in the city what is played is one thing for all beats, and its rules are asked for by `fight` (src/one/stories/city/quiet.ts); a beat may come later than its name */
const rules = (p: Playing): Rules | undefined => (p as { fight?: Rules }).fight, own = <T>(p: Playing): T => (rules(p) ?? p) as unknown as T;
export const hands18: Plays = {
  begins() { /* (`acts` asks: what he goes by may come later than the beat) */ },
  acts(n) {
    const { g, p, id } = n, r = rules(p); if (r) lies(r.at ?? null);
    if (id === 'loud' && own<{ soft?: Soft }>(p).soft && !bots.has(n)) bots.set(n, new Bot(g.fight, ORDINARY, `m18 loud ${n.tries}`, { ranged: false, hook: false }, n.hand)); if (id === 'lift' && !gives.has(n)) gives.set(n, { up: 0, t: 0 });
    if ((id === 'softly' || id === 'bottles' || id === 'edge') && !n.think && own<{ one?: OneOnOne }>(p).one) { const { one } = own<{ one: OneOnOne }>(p), bot = new DuelBot(g.fight, one.foe, 'person', `m18 ${id} ${n.tries}`); n.hand = bot.hand as Hand; n.think = () => { if (n.p.prompt?.press === 'interact' && n.t - n.pressed > 0.4) { n.pressed = n.t; bot.hand.tap('interact'); } bot.think(); n.look.yaw = bot.look.yaw; n.look.pitch = bot.look.pitch; }; }
    const { hand, look } = n, h = g.hero.pos; if (n.think) { n.think(); return; } hand.now += 1 / 60; hand.move.x = hand.move.y = 0; const { prompt } = p, press = prompt?.press, go = (to: Vec, near = 0.12): boolean => { if (flat(h, to) < near) return true; look.yaw = Math.atan2(h.x - to.x, h.z - to.z); hand.move.y = 1; return false; }, tap = (every = 0.4): void => { if (n.t - n.pressed > every) { n.pressed = n.t; hand.tap('interact'); } };
    if (prompt?.hold && press === 'interact') { hand.press('interact'); return; } if (hand.isHeld('interact')) hand.release('interact');
    if (id === 'door') { // from behind, and at his pace
      const { hush } = own<{ hush?: Hush }>(p), door = r?.door ?? HERE, me = door.from(h), walks = (to: Vec, near: number): boolean => go(door.to(to.x, to.y, to.z), near); if (!hush) return; if (hush.held) { if (hush.heldT > 0.6) tap(); return; } if (hush.offer) { tap(); return; }
      const w = hush.watches.filter((q) => q.up).sort((a, b) => flat(a.pos, me) - flat(b.pos, me))[0]; if (!w) { go((p as { to?: Vec }).to!); return; } const s = Math.sin(w.facing), c = Math.cos(w.facing), back = (me.x - w.pos.x) * s + (me.z - w.pos.z) * c < -0.2, to = { x: w.pos.x - s * 0.95, y: 0, z: w.pos.z - c * 0.95 };
      // (while he comes the other way he waits, behind the people)
      if (back || flat(me, w.pos) < 1.4) walks(to, 0.1); else walks({ x: Math.sign(w.pos.x) * 0.6, y: 0, z: r ? standsAt({ id: 'm18 gate' }).waits : 8.2 }, 0.3); return;
    }
    if (id === 'climb') { // up over the crates, and out through the floor above
      const from = degOf(h); if (from < CLIMB.crates - 5.5) { go(round(h, beside(CLIMB.crates, 1.6, -0.9))); return; } const i = h.y < up(0.9) ? 0 : h.y < up(1.9) ? 1 : h.y < up(2.85) ? 2 : 3, to = [beside(CLIMB.crates, 1.2, -0.9), beside(CLIMB.crates, 0.1, -0.9), beside(CLIMB.crates, -1.1, -0.9), beside(CLIMB.crates, -2.6, -0.9)][i]!; go(to); if (g.hero.grounded && n.t - n.pressed > 0.5) { n.pressed = n.t; hand.press('jump'); } else if (n.t - n.pressed > 0.25) hand.release('jump'); return;
    }
    if (id === 'lift') { // he waits for it at the gap in the rail
      const { weight } = own<{ weight?: { y: number; up: boolean } }>(p); if (!weight) return; const s = gives.get(n)!, edge = at(CLIMB.weight.deg, RING.rail + 0.25), mid = at(CLIMB.weight.deg, CLIMB.weight.r), top = RING.storey * (1 + CLIMB.floors), jump = (): void => { if (g.hero.grounded && n.t - n.pressed > 0.6) { n.pressed = n.t; hand.press('jump'); } }; if (n.t - n.pressed > 0.2) hand.release('jump');
      if (weight.up) { if (weight.y < top - 0.05) { go(mid, 0.3); return; } if (rOf(h) < RING.rail - 0.4) { go(at(CLIMB.weight.deg, RING.mid)); jump(); } else go(at(CLIMB.weight.deg, RING.mid)); return; } if (rOf(h) > RING.rail - 0.3 && h.y < up(RING.storey + 0.5)) { if (s.up) { go(mid); return; } if (!go(round(h, edge), 0.2) || press !== 'jump') return; s.up = 1; jump(); go(mid); return; } go(mid, 0.3); return;
    }
    if (id === 'loud') {
      const { soft, word, spear } = own<{ soft?: Soft; word: boolean; spear: boolean }>(p), bot = bots.get(n); if (!soft || !bot || p.hands === 'none') return; const sway = [...soft.sway.keys()].sort((a, b) => flat(a.pos, h) - flat(b.pos, h))[0]; if (soft.offer) { tap(0.3); return; } if (sway && flat(sway.pos, h) < 6) { go(sway.pos, 1); return; }
      if (spear && n.t - n.pressed > 0.5) { n.pressed = n.t; hand.move.x = 1; hand.tap('dodge'); return; } const round31 = (p as { to?: Vec | null }).to; if (round31) { go(round(h, round31)); return; } void word; hand.now -= 1 / 60; bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; return;
    }
    if (press === 'interact') { tap(); return; } const { to } = p as { to?: Vec | null }; if (p.hands !== 'none' && to && flat(h, to) > 0.3) go(LANDINGS.includes(id) ? round(h, to) : to);
  },
};
export type Eighteen = Bare;
/** in the page */
export const plays = () => byKeys(hands18);
