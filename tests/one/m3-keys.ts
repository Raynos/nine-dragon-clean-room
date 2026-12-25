// Mission 3 in the running city, by real key events: for the walk tools/walks/the-door.mjs, which brings this module into the page. He goes up past the cart, fights for the wardrobe,
// follows the ground's own way over the terrace, learns how Kang is moved, goes down to the gate and back, and holds the gap beside him. No test is in here.
import type { Vec } from '../../src/core/hook';
import { RED_DOOR } from '../../src/districts/red-door/doorway';
import { FLIGHT, LANDING } from '../../src/one/m3/landing';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { learns, type Way } from './kang-stair';
import { fights, plain } from './m12-hands';

const DT = 1 / 60, bots = new WeakMap<Now, () => void>(), ways = new WeakMap<Now, Way>(), paths = new WeakMap<Now, Vec[]>(), up = new WeakMap<Now, number>();
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } } }
const where: Where = () => { const { visit } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m3 ?? '', over = visit.quests.done('m3'); return { id, on: !!id && !over, over }; };
const tap = (n: Now, a: Parameters<Now['hand']['tap']>[0], every: number): void => { if (n.t - n.pressed > every) { n.pressed = n.t; n.hand.tap(a); } };
/** he looks there and goes; how far it is (m) */
const goes = (n: Now, to: { x: number; z: number }, near = 0.4): number => { const h = n.g.hero.pos, d = Math.hypot(h.x - to.x, h.z - to.z); n.look.yaw = Math.atan2(h.x - to.x, h.z - to.z); n.look.pitch = -0.1; n.hand.move.x = 0; n.hand.move.y = d > near ? 1 : 0; return d; };

export const hands3: Plays = {
  begins(n) { if (n.id === 'kang') ways.set(n, learns(6, n.tries > 0)); },
  acts(n) {
    const { g, p, id, hand } = n, { hero, fight } = g, h = hero.pos, l = LANDING.from(h);
    if (p.hands === 'none') return;
    if (id === 'wardrobe') {
      // (up the free side of the flight, past the cart; and then whoever comes)
      if (l.y < -0.25 && !fight.foes.some((f) => f.alive && f.awake && Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < 2.4)) { hand.now += DT; goes(n, l.z > FLIGHT.run ? LANDING.to(0.7, 0, FLIGHT.run - 0.2) : LANDING.to(0.6, 0, -1.2)); return; }
      let b = bots.get(n); if (!b) bots.set(n, (b = fights(n, 'm3'))); b(); return;
    }
    hand.now += DT; hand.move.x = hand.move.y = 0;
    if (id === 'climb') {
      const on = [LANDING.to(FLIGHT.up, 0, -0.5), LANDING.to(FLIGHT.up, 0, FLIGHT.run + 0.5)], i = /* (the fight may have gone up the flight with him: then he is there already) */ l.y > FLIGHT.rise - 0.6 ? 2 : up.get(n) ?? 0; if (i < 2) { if (goes(n, on[i]!, 0.3) < 0.5) up.set(n, i + 1); return; }
      let path = paths.get(n); if (!path) { const to = RED_DOOR.to(0, -0.6, 3.6); paths.set(n, (path = [...(fight.nav.path(h, to) ?? []), to])); } while (path.length > 1 && Math.hypot(path[0]!.x - h.x, path[0]!.z - h.z) < 0.6) path.shift(); goes(n, path[0]!); return;
    }
    if (id === 'kang') {
      const f = fight.foes.filter((q) => q.alive).sort((a, b) => Math.hypot(a.pos.x - h.x, a.pos.z - h.z) - Math.hypot(b.pos.x - h.x, b.pos.z - h.z))[0]; if (!f) return; const a = f.act, d = Math.hypot(f.pos.x - h.x, f.pos.z - h.z); n.look.yaw = Math.atan2(h.x - f.pos.x, h.z - f.pos.z); n.look.pitch = -0.12;
      // (his own dodges had put him outside the stair's rail, beside the box: straight at Kang he walked against it for 200 s. So he goes round by the foot of the steps, as anybody would who sees it. 25 December 2026)
      const r = RED_DOOR.from(h); if (Math.abs(r.x) > (r.z < 3 ? 1.75 : 1.1) && r.z < 6) { hand.release('parry'); goes(n, r.z < 3.2 ? RED_DOOR.to(r.x + Math.sign(r.x) * 0.5, 0, 3.6) : RED_DOOR.to(0, 0, 3.6), 0.1); return; }
      ways.get(n)!({ hand, t: n.t, n: Math.round(n.t / DT), d, left: a && !a.tell.struck && !a.tell.attack.feint ? a.tell.strikeAt - fight.time : Infinity, told: !!p.prompt, breathes: !!a?.tell.attack.feint, tick: Math.round(n.t / DT) }); return;
    }
    if (id === 'mat') {
      // (every sign is stopped at the last moment; thrown back into the hall he walks to his mat again)
      const tell = fight.director.tells.find((x) => !x.struck && !x.cancelled), since = up.get(n) ?? -1; n.look.yaw = Math.PI + RED_DOOR.out; n.look.pitch = -0.12;
      if (tell && since < 0 && tell.strikeAt - fight.time < 0.26) { up.set(n, n.t); hand.press('parry'); } else if (since >= 0 && n.t - since > 0.5) { hand.release('parry'); up.set(n, -1); } else if (since < 0 && RED_DOOR.from(h).z < -0.4) hand.move.y = 1; return;
    }
    hand.now -= DT; plain(n); if (id === 'hang' && !p.prompt && !(p as { to?: Vec | null }).to) tap(n, 'interact', 1);
  },
};
/** in the page */
export const plays = () => byKeys(hands3, where);
