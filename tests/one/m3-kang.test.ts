// Kang on his step (M3), on a stair of the same measure: who stands still and blocks moves him, in a minute or so, and nobody else ever does.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Cue, Game } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { GridNav } from '../../src/foes/nav';
import { block, steps } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { Moves } from '../../src/moves/moves';
import { kangOn, RULES, type Kang } from '../../src/one/m3/kang';
import { yard } from '../move/hands';

const STAIR = [block(-3.8, 3.8, -1, 0, 0, 3.2, 'floor'), block(-3.8, 3.8, 0, 6, -0.4, 0), ...steps(0, -5.1, 3.2 + 30 * 0.34, '-z', 30, 0.17, 0.34, 3.8), block(-3.8, 3.8, -6.1, -5.1, 13.4, 20.4, 'floor'), block(-4.2, -3.8, -6, 6, -0.4, 20.4), block(3.8, 4.2, -6, 6, -0.4, 20.4)];
const MARKS = { kang: { at: { x: 0, y: 0, z: 0.62 }, facing: 0 }, 'before-kang': { at: { x: 0, y: 0, z: 2.4 }, facing: Math.PI } };
type Now = { hand: Hand; t: number; n: number; /** to him (m) */ d: number; /** till his blow lands (s) */ left: number; tick: number };
type Way = (s: Now) => void;
async function fights(way: Way, o: { cap?: number; tries?: number; knows?: boolean; each?: (k: Kang) => void } = {}) {
  const place = await yard(STAIR), hero = new Climber(place, { x: 0, y: 0.05, z: 2.4 }, Math.PI), fight = new Fight({ level: 3, seed: 3, hero, place, nav: new GridNav(place.phys, { min: { x: -4, y: -6, z: -1 }, max: { x: 4, y: 3, z: 21 } }) });
  if (o.knows === false) fight.moves = new Moves(fight, { does: () => false });
  const shown: string[] = [], sounds: string[] = [], hand = new Hand(), look = { yaw: 0, pitch: -0.12 };
  const game = { id: 'stair', scene: new THREE.Scene(), hero, fight, marks: MARKS, wears: () => {}, sound: (s: string) => sounds.push(s), show: (n: string, h: string) => { shown.push(`${n} ${h}`); return true; }, put: (m: keyof typeof MARKS) => { hero.teleport(MARKS[m].at as Vec, MARKS[m].facing); } } as unknown as Game;
  const { kang, playing } = kangOn({ game, fresh: true, tries: o.tries ?? 0 } as unknown as Cue); let hurts = 0, least = 9, low = 0, began = -1; fight.on((e) => { if (e.type === 'hurt' || e.type === 'scathed') hurts++; });
  const end = (is: string, t: number) => { playing.stop(); return { is, t, heel: kang.heel, tried: kang.tried, hurts, hp: fight.fighter.hp / fight.fighter.maxHp, least, low, began, shown, sounds, throws: sounds.filter((s) => s === 'land_heavy').length, left: fight.foes.length }; };
  for (let n = 0; n < (o.cap ?? 180) * 60; n++) {
    const f = kang.f, a = f.act, t = n / 60; hand.now += M.tick; hand.move.x = hand.move.y = 0;
    look.yaw = Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) - Math.PI;
    way({ hand, t, n, d: Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z), left: a && !a.tell.struck && !a.tell.attack.feint ? a.tell.strikeAt - fight.time : Infinity, tick: n });
    fight.tick(hand, look); o.each?.(kang); if (fight.fighter.alive) least = Math.min(least, hero.pos.z); low = Math.max(low, hero.pos.z); if (began < 0 && kang.strikes) began = t;
    const is = playing.tick(M.tick); if (is !== 'on') return end(is, t);
  }
  return end('on', o.cap ?? 180);
}
/** Somebody who has never seen him: he tries it three times with a look in between, gets out of the way of the first two, then stands there, and falls for it now and then */
const learns = (misses: number): Way => {
  let blows = 0, was = false, up = 0, next = 1.5, tries = 0;
  return (s) => {
    const { hand } = s, comes = s.left < 9; if (comes && !was) blows++; was = comes;
    if (!comes && tries < 3) { near(s, 2); if (s.d < 2.6 && s.t > next) { hand.tap('attack'); next = s.t + 4.5; tries++; } return; }
    if (comes && (blows <= 2 || blows % misses === 0)) { if (s.left < 0.45) { hand.move.x = 1; hand.tap('dodge'); } return; }
    if (comes && s.left < 0.5 && s.d < 3.4) { hand.press('parry'); up = s.t; return; }
    if (hand.isHeld('parry') && s.t - up > 0.25) hand.release('parry');
    if (!hand.isHeld('parry')) near(s, 2.3);
  };
};
const near = (s: Now, to: number): void => { s.hand.move.y = s.d > to ? 1 : 0; };
/** he tries what anybody would, and once Kang swings he stands there and holds his blade up. `late`: only when so little is left (s); `slips`: and every so many blows he moves too early instead */
const stands = (late: number, slips = 0): Way => {
  let blows = 0, was = false, up = 0, struck = false;
  return (s) => {
    const { hand } = s, comes = s.left < 9; if (comes) struck = true; if (comes && !was) blows++; was = comes;
    if (!struck) { near(s, 2); if (s.d < 2.6 && s.n % 25 === 0) hand.tap('attack'); return; }
    if (comes && slips && blows % slips === 0) { if (s.left < 0.5) { hand.move.x = 1; } return; }
    if (comes && s.left < late) { hand.press('parry'); up = s.t; return; }
    if (hand.isHeld('parry') && s.t - up > 0.25) hand.release('parry');
    if (!hand.isHeld('parry')) near(s, 2.3);
  };
};
it('who tries, looks, and then stands still and blocks has him over the sill in a minute or so', async () => {
  for (const [name, way] of [['knows it', stands(0.35)], ['early', stands(1.5)], ['ordinary', learns(4)], ['clumsy', learns(2)]] as const) {
    const r = await fights(way); console.log('KANG', name, JSON.stringify(r, (k, v) => (k === 'sounds' ? v.length : typeof v === 'number' ? +v.toFixed(2) : v)));
    expect(r.is, name).toBe('done'); expect(r.heel).toBe(RULES.inches); expect(r.shown).toEqual(['door down']); expect(r.t, name).toBeGreaterThan(name === 'ordinary' ? 50 : 30); expect(r.t, name).toBeLessThan(name === 'clumsy' ? 130 : 95); expect(r.left).toBe(0);
  }
}, 90_000);

let rests = 0, breath = false;
const every = (s: Now, n: number, what: 'attack' | 'heavy' | 'jump' | 'grapple', at = 0): void => { if (s.n % n === at) s.hand.tap(what); };
const out = (x: number, y: number, how: 'dodge' | 'parry' = 'dodge'): Way => (s) => { rests--; s.hand.release('parry'); if (s.left < 0.2 && s.d < 4.5) { s.hand.move.x = x; s.hand.move.y = y; if (rests <= 0) { s.hand.tap(how); rests = 36; } return; } near(s, 1.9); if (s.d < 2.6) every(s, 14, 'attack'); };
const WAYS: Record<string, Way> = {
  'cuts without a pause': (s) => { near(s, 1.6); if (s.d < 3) every(s, 7, 'attack'); }, 'heavy ones only': (s) => { near(s, 1.6); every(s, 30, 'heavy'); },
  'round to the right': (s) => { near(s, 1.7); s.hand.move.x = 1; every(s, 24, 'attack'); }, 'round to the left': (s) => { near(s, 1.7); s.hand.move.x = -1; every(s, 24, 'attack'); },
  'dodge right, cut': out(1, 0), 'dodge left, cut': out(-1, 0), 'dodge back, cut': out(0, -1), 'dodge at him, cut': out(0, 1),
  'dashes past him': (s) => { s.hand.move.y = 1; every(s, 40, 'jump', 20); if (s.n % 40 === 0) s.hand.tap('dodge'); },
  'jump and cut': (s) => { s.hand.move.y = 1; every(s, 50, 'jump'); every(s, 50, 'attack', 18); }, 'hook, then cut': (s) => { near(s, 1.6); every(s, 60, 'grapple'); if (s.d < 3) every(s, 20, 'attack', 10); },
  'holds it up and walks': (s) => { near(s, 0.4); s.hand.move.x = Math.sin(s.t * 3) * 0.6; s.hand.press('parry'); },
};
it.each(Object.keys(WAYS))('%s: he does not move', async (way) => {
  const r = await fights(WAYS[way], { cap: 62 }); console.log('WAY', way, r.is, r.t.toFixed(1), 'heel', r.heel, 'hurts', r.hurts, 'lowest', r.low.toFixed(1));
  expect(r.is).not.toBe('done'); expect(r.least, 'he is past him').toBeGreaterThan(0.2); expect(r.hurts).toBeGreaterThan(2);
}, 60_000);
it('the same hands without the Stop do not move him either', async () => { const r = await fights(stands(0.35), { knows: false, cap: 60 }); expect(r.heel).toBe(0); expect(r.is).not.toBe('done'); }, 60_000);
it('a cut costs six steps, and a dash twelve', async () => {
  const c = await fights((s) => { near(s, 2); if (s.n > 40 && s.n < 60) every(s, 10, 'attack'); if (s.n > 60) s.hand.move.y = 0; }, { cap: 3 }), d = await fights((s) => { if (s.n < 45) near(s, 1.9); else if (s.n < 60) { s.hand.move.y = 1; if (s.n === 46) s.hand.tap('dodge'); } }, { cap: 4 });
  console.log('STAIRS', c.low.toFixed(2), d.low.toFixed(2)); expect(c.low).toBeGreaterThan(4.8); expect(c.low).toBeLessThan(6.2); expect(d.low).toBeGreaterThan(6.8); expect(d.low).toBeLessThan(8.6);
}, 60_000);
it('he breathes in and there is nothing in it: whoever moves then goes down the stair', async () => {
  const stood = stands(0.35); let moved = 0;
  const r = await fights((s) => { stood(s); if (s.hand.now > 0 && breath && !moved++) { s.hand.release('parry'); s.hand.move.x = 1; s.hand.tap('dodge'); } }, { cap: 90, each: (k) => { breath = k.f.act?.tell.attack.feint === true; } });
  expect(moved).toBeGreaterThan(0); expect(r.is).toBe('done'); expect(r.throws).toBeGreaterThan((await fights(stands(0.35))).throws);
}, 60_000);
it('nobody has to find out that nothing works: he begins by himself, and at once after a retry', async () => {
  const idle = await fights((s) => near(s, 2.2), { cap: 30 }); expect(idle.began).toBeGreaterThan(15); expect(idle.began).toBeLessThan(25); expect(idle.hurts).toBeGreaterThan(0);
  const again = await fights((s) => near(s, 2.2), { cap: 6, tries: 1 }); expect(again.began).toBeLessThan(0.1); expect(again.hurts).toBeGreaterThan(0);
}, 60_000);
