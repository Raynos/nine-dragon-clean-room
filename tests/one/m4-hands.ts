// Missions 4 and 5 in the running page, by real key events: for the walks tools/walks/mission-4.mjs and mission-5.mjs, which bring this module into it. He thinks
// as in their tests (m4-player.ts, m5-desk.ts). No test is in here.
import { player, type Plays as P4, type Seen } from './m4-player';
import type { M4Beat } from '../../src/one/m4';
import { LEDGE, LOCK, TERRACE, TUNNEL } from '../../src/one/m5-places';
import { HALL, type WuFight } from '../../src/one/m5-wu';
import { byKeys, type Now, type Plays } from './by-keys';
import { fights } from './m12-hands';

const DT = 1 / 60;
let press = (): void => {}; const four = player({ press: () => press() });
export const hands4: Plays = {
  begins() {},
  acts(n) { n.hand.now += DT; press = () => { n.hand.tap('interact'); }; const g = n.g, seen: Seen = { fight: g.fight, hero: g.hero, hand: n.hand, cam: n.look, marks: g.marks }; four(n.id as M4Beat, seen, n.p as unknown as P4, n.t); },
};
const way = new WeakMap<Now, number>(), bots = new WeakMap<Now, () => void>();
export const hands5: Plays = {
  begins() {},
  acts(n) {
    const { g, p, id, hand, look } = n, h = g.hero.pos, tap = (a: Parameters<typeof hand.tap>[0], every: number): void => { if (n.t - n.pressed > every) { n.pressed = n.t; hand.tap(a); } }; hand.move.x = hand.move.y = 0;
    const go = (x: number, z: number, near = 0.25, looks = true): boolean => { const d = Math.hypot(x - h.x, z - h.z); if (d < near) return true; const a = Math.atan2(h.x - x, h.z - z); if (looks) look.yaw = a; const off = looks ? 0 : a - look.yaw; hand.move.x = -Math.sin(off); hand.move.y = Math.cos(off); return false; };
    const walks = (all: readonly (readonly [number, number])[]): void => { const i = Math.min(way.get(n) ?? 0, all.length - 1), [x, z] = all[i]!; if (go(x, z, 0.45)) way.set(n, i + 1); };
    if (p.hands === 'none') return; const foe = id === 'gate' && g.fight.foes.some((f) => f.alive && f.pos.y < 2);
    if (foe) { let b = bots.get(n); if (!b) bots.set(n, (b = fights(n, 'm5'))); b(); return; } hand.now += DT;
    if (id === 'gallery') walks([[0, 8.8]]); else if (id === 'lights') walks([[1.2, -50.4], [TUNNEL.x - 0.6, TUNNEL.z]]); else if (id === 'house') walks([[0, 20], [0, 8]]);
    else if (id === 'goodnight') { if (p.use?.()) tap('interact', 0.6); else walks([[0.15, g.marks.talk.at.z]]); }
    else if (id === 'glide') {
      const high = h.y > LEDGE - 0.5 && g.hero.grounded, jump = (): void => { if (!hand.isHeld('jump')) hand.press('jump'); }; look.yaw = 0; if (high) go(0, -20); else go(0, -186.5, 0.6);
      if (high) { if (h.z < -4.2) jump(); else if (hand.isHeld('jump')) hand.release('jump'); } else if (!g.hero.grounded && g.hero.st !== 'glide' && g.hero.vel.y < 0 && h.y < LEDGE + 0.6) { if (n.t - n.pressed > 0.4) { n.pressed = n.t; hand.release('jump'); } else jump(); } else if (g.hero.grounded) hand.release('jump'); void TERRACE;
    } else if (id === 'gate') {
      const to = (p as { to?: { z: number } }).to, open = !!to && to.z < -12.5; if (p.prompt) { look.yaw = Math.atan2(h.x - LOCK.x, h.z - LOCK.z); if (!hand.isHeld('interact')) hand.press('interact'); return; } hand.release('interact'); if (open) walks([[0, -9.6], [0, -17]]); else go(LOCK.x - 0.75, LOCK.z, 0.3);
    } else if (id === 'wu') {
      const w = (g.fight as unknown as { moves?: { w?: WuFight } }).moves?.w; if (!w) return; const { act } = w.foe; look.yaw = Math.atan2(h.x - w.aims.x, h.z - w.aims.z); if (act && !act.tell.struck) { if (act.tell.strikeAt - g.fight.time < 0.14) tap('parry', 0.5); return; }
      if (w.moving) { go(0, w.frontZ + 2); return; } if (go(w.stage === 1 ? HALL.handle.x - 0.3 : h.x, w.frontZ + 1.15, 0.18, false) && (w.stage === 1 || w.open)) tap('attack', 0.4);
    } else if (id === 'collar') tap('attack', 0.7); else if (p.use?.()) tap('interact', 0.6);
  },
};
/** in the page: the mission that is open */
export const plays = () => byKeys(new URLSearchParams(location.search).get('m') === '5' ? hands5 : hands4);
