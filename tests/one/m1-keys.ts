// Mission 1 in the running city, by real key events: for the walk tools/walks/one-hand.mjs, which brings this module into the page. He gets in at the lookout,
// answers, climbs out through the hatch, fights on the roof, goes over to the other car by the lamp and back, and gets up again under the square. No test is in here.
import type { Vec } from '../../src/core/hook';
import { FLOOR, X } from '../../src/one/m1/line';
import { APART } from '../../src/move/gap';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fingers } from './by-fingers';
import { fights } from './m12-hands';

const DT = 1 / 60, bots = new WeakMap<Now, () => void>(), aired = new WeakMap<Now, number>();
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } } }
const where: Where = () => { const { visit } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m1 ?? '', over = visit.quests.done('m1'); return { id, on: !!id && !over, over }; };

/** (his own eyes would tell him: nobody walks off a roof towards a man on the other one) */
const keeps = (n: Now): void => {
  const h = n.g.hero.pos, m = n.hand.move, mid = Math.abs(h.x - X) < APART / 2 ? X : X + APART; if (h.y < FLOOR + 2.5) return; const s = Math.sin(n.look.yaw), c = Math.cos(n.look.yaw), x = m.x * c - m.y * s, z = -m.x * s - m.y * c; if (Math.abs(h.x - mid) < 0.7 || x * (h.x - mid) <= 0) return; m.x = -s * z; m.y = -c * z;
};
/** He is new: a move is his only once the screen has named it. What it never names he does after 20 s all the same, and the walk's log has it */
const told = new Set<string>(), asked = new Map<string, number>();
const taught = (n: Now, word: string): boolean => {
  if (told.has(word)) return true; const box = document.querySelector<HTMLElement>('.hint-box'), says = box && !box.hidden ? box.textContent ?? '' : '', from = asked.get(word) ?? n.t; asked.set(word, from);
  if (!says.includes(word) && n.t - from < 20) return false; told.add(word); console.info(says.includes(word) ? `him: the screen teaches him "${says}" after ${(n.t - from).toFixed(0)} s` : `him: NOTHING ON THE SCREEN taught him "${word}" for 20 s, and he does it all the same`); return true;
};
export const hands1: Plays = {
  begins() {},
  acts(n) {
    const { g, p, id, look } = n, { hero, fight } = g, h = hero.pos, tap = (a: Parameters<typeof n.hand.tap>[0], every: number): void => { if (n.t - n.pressed > every) { n.pressed = n.t; n.hand.tap(a); } };
    const sees = (to: Vec): number => { look.yaw = Math.atan2(h.x - to.x, h.z - to.z); return Math.hypot(h.x - to.x, h.z - to.z); }, foe = p.hands !== 'none' && id !== 'fight' && fight.foes.some((f) => f.alive && f.awake && !f.yielded && !f.line?.held);
    if (foe) { let b = bots.get(n); if (!b) bots.set(n, (b = fights(n, 'm1'))); b(); keeps(n); return; }
    const { hand } = n; hand.now += DT; hand.move.x = hand.move.y = 0; if (p.hands === 'none') { if (id === 'wreck') tap('jump', 1.2); return; }
    if (id === 'fight') {
      // (she is met with the blade, and answered)
      const her = fight.foes.find((f) => f.alive); if (!her) return; const d = sees(her.pos), { act } = her; if (d > 2.6) hand.move.y = 1; if (act && !act.tell.struck) { if (act.tell.strikeAt - fight.time < 0.12) tap('parry', 0.4); } else if (d < 2.6) tap('attack', 0.45); return;
    }
    look.pitch = -0.1; const to = (p as { to?: Vec | null }).to;
    if (id === 'hatch') {
      // (under it, a jump, another in the air, the edge, and up)
      if (!to || h.y > to.y + 0.6) return; if (hero.st === 'hang') { hand.move.y = 1; tap('jump', 0.5); return; }
      if (hero.grounded) { aired.set(n, 0); if (sees({ ...to, z: to.z + 0.15 }) > 0.2) hand.move.y = 1; else if (taught(n, 'Jump')) tap('jump', 0.7); return; }
      const t = (aired.get(n) ?? 0) + DT; aired.set(n, t); if (t > 0.28 && t < 0.32) hand.tap('jump'); /* (there is nothing to hold in the middle of it: up, and then to its edge) */ sees({ ...to, z: to.z + 3 }); if (t > 0.45) hand.move.y = 1; return;
    }
    if (p.use?.()) { tap('interact', 0.8); return; }
    if (id === 'gap') { if (!to) return; const d = sees(to); if (Math.abs(h.x - to.x) > 5) { look.pitch = 0.06; /* (put back after a loss he is 0.1 m too far for his hook: a step to the edge) */ if (hero.grounded && !hero.hook && Math.abs(h.x - X) < 1.6) hand.move.y = 1; else if (hero.grounded && taught(n, 'Hook')) tap('grapple', 1.2); } else if (d > 1) hand.move.y = 1; return; }
    // (back: the lamp of his own car is where the lens turns by itself)
    if (id === 'over') { look.yaw = Math.PI / 2; look.pitch = 0.06; if (hero.grounded) tap('grapple', 0.9); }
  },
};
/** in the page */
export const plays = () => byKeys(hands1, where);
/** the same on a phone */
export const touches = () => { const f = fingers(); return Object.assign(byKeys(hands1, where, f.sends, f.turns), { missed: f.missed }); };
