// Missions 4 and 5 in the running page, by real key events: for the walks tools/walks/the-show.mjs and nine-oclock.mjs, which bring this module into it. He thinks
// as in their tests (m4-player.ts, m5-wu.test.ts). No test is in here.
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { Rain } from '../../src/one/m4/rain';
import { ordinary, type Seen } from './m4-player';
import { LOCK, SWITCH, TUNNEL } from '../../src/one/m5-where';
import { HALL, type WuFight } from '../../src/one/m5-wu';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';

const DT = 1 / 60;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const looks = (n: Now, at: Vec): void => { const h = n.g.hero.pos; n.look.yaw = Math.atan2(h.x - at.x, h.z - at.z); n.look.pitch = -0.1; };
/** up the boards, over the rim with the umbrella held, and down to where he is led; off the street's end again, and on to the bridge */
function glides(n: Now, byStreet = false): () => void {
  let next = 0; return () => {
    const { hero } = n.g, { hand } = n, h = hero.pos, to = (n.p as { to?: Vec | null }).to; hand.now += DT; hand.move.x = hand.move.y = 0; if (!to) return; /* (round the huts to the foot of the boards) */ if (hero.grounded && Math.abs(to.y - h.y) < 0.6 && flat(h, to) > 0.5) { hand.now -= DT; plain(n, true); return; } looks(n, to); if (flat(h, to) > 0.4) hand.move.y = 1;
    if (!hero.grounded) { if (hero.st === 'glide') return; if (n.t > next) { if (hand.isHeld('jump')) hand.release('jump'); else hand.press('jump'); next = n.t + 0.35; } return; }
    if (hand.isHeld('jump')) hand.release('jump');
    if (byStreet && n.p.count && !n.p.prompt) { hand.move.y = 0; return; }
    if (h.y > to.y + 1.5 && n.t > next && (n.p.prompt || h.y < 200)) { next = n.t + 0.5; hand.press('jump'); }
  };
}
/** fights whoever stands near him, and goes on where he is led */
function brawls(n: Now): () => void { const blow = fights(n, `m4 ${n.id}`); return () => { const h = n.g.hero.pos; if (n.g.fight.foes.some((f) => f.alive && f.awake && !f.gone && !f.yielded && flat(f.pos, h) < 9 && Math.abs(f.pos.y - h.y) < 2.5)) blow(); else plain(n); }; }
/** in the hall, against her */
function rains(n: Now): () => void {
  const mind = ordinary(), rng = new Rng(`rain ${n.tries}`); return () => { const r = (n.p as Playing & { fight?: Rain | null }).fight; n.hand.now += DT; if (!r || r.beaten) { n.hand.move.x = n.hand.move.y = 0; if (n.hand.isHeld('parry')) n.hand.release('parry'); return; } mind({ fight: n.g.fight, hero: n.g.hero, hand: n.hand, cam: n.look, marks: {} } as unknown as Seen, r, {}, rng); };
}
const OWN: Readonly<Record<string, (n: Now) => () => void>> = { glide: n => glides(n, true), queue: brawls, rain: rains, squad: brawls, backstage: brawls };
export const hands4: Plays = { begins(n) { const own = OWN[n.id]; if (own) n.think = own(n); }, acts(n) { if (n.think && n.p.hands !== 'none') n.think(); else plain(n); } };
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const way = new WeakMap<Now, number>(), bots = new WeakMap<Now, () => void>();
/** in the switch hall he thinks in its metres, and in the city he follows the mark */
export const hands5: Plays = {
  begins(n) { if (n.id === 'glide') n.think = glides(n); },
  acts(n) {
    const { g, p, id, hand, look } = n; if (p.hands === 'none') { if (id === 'collar') { hand.now += DT; if (p.asks && n.t - n.pressed > 0.7) { n.pressed = n.t; hand.tap('attack'); } } else plain(n); return; } if (n.think) { n.think(); return; }
    if (!['gallery', 'gate', 'wu', 'lights'].includes(id)) { plain(n); return; }
    const h = SWITCH.from(g.hero.pos), tap = (a: Parameters<typeof hand.tap>[0], every: number): void => { if (n.t - n.pressed > every) { n.pressed = n.t; hand.tap(a); } }; hand.move.x = hand.move.y = 0;
    const go = (x: number, z: number, near = 0.25, looks = true): boolean => { const d = Math.hypot(x - h.x, z - h.z); if (d < near) return true; const a = Math.atan2(h.x - x, h.z - z) + SWITCH.out; if (looks) look.yaw = a; const off = looks ? 0 : a - look.yaw; hand.move.x = -Math.sin(off); hand.move.y = Math.cos(off); return false; };
    const walks = (all: readonly (readonly [number, number])[]): void => { const i = Math.min(way.get(n) ?? 0, all.length - 1), [x, z] = all[i]!; if (go(x, z, 0.45)) way.set(n, i + 1); };
    if (id === 'gate' && g.fight.foes.some((f) => { const q = SWITCH.from(f.pos); /* (the street's gang is not in here) */ return f.alive && !f.gone && Math.abs(q.x) < 6 && Math.abs(q.z) < 30 && q.y < 2; })) { let b = bots.get(n); if (!b) bots.set(n, (b = fights(n, 'm5'))); b(); return; } hand.now += DT;
    if (id === 'gallery') walks([[0, 8.8]]); else if (id === 'lights') walks([[1.2, -50.4], [TUNNEL.x - 0.6, TUNNEL.z]]);
    else if (id === 'gate') {
      const to = (p as { to?: Vec }).to, open = !!to && SWITCH.from(to).z < -12.5; if (p.prompt) { look.yaw = Math.atan2(h.x - LOCK.x, h.z - LOCK.z) + SWITCH.out; if (!hand.isHeld('interact')) hand.press('interact'); return; } hand.release('interact'); if (open) walks([[0, -9.6], [0, -17]]); else if (h.z > -6.2) go(0.05, -6.6, 0.3); /* (between the two boxes) */ else go(LOCK.x - 0.75, LOCK.z, 0.3);
    } else {
      const w = (g.fight as unknown as { moves?: { w?: WuFight } }).moves?.w, at = g.hero.pos; if (!w) return; const { act } = w.foe; look.yaw = Math.atan2(at.x - w.aims.x, at.z - w.aims.z); if (act && !act.tell.struck) { if (act.tell.strikeAt - g.fight.time < 0.14) tap('parry', 0.5); return; }
      if (w.moving) { go(0, w.frontZ + 2); return; } if (go(w.stage === 1 ? HALL.handle.x - 0.3 : h.x, w.frontZ + 1.15, 0.18, false) && (w.stage === 1 || w.open)) tap('attack', 0.4);
    }
  },
};
const inCity = (mission: string): Where => () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at[mission] ?? '', over = visit.quests.done(mission); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page: missions 4 and 5, in the city */ export const plays4 = () => byKeys(hands4, inCity('m4')), plays5 = () => byKeys(hands5, inCity('m5'));
