// Mak in the city (src/zone/open/mak.ts): what his room, its doors and the camps that help make of his rules. The rules themselves: tests/foes/mak.test.ts.
import { describe, expect, it } from 'vitest';
import crews from '../../story/crews.json';
import { card } from '../../src/districts/door-room/card';
import { ROOM, makSolids } from '../../src/districts/new-tower/mak';
import { ORDINARY } from '../../src/combat/bot';
import { makIn, type MakEvent } from '../../src/foes/bosses/mak';
import { roundOf } from '../../src/zone/open/mak';
import { yard } from '../foes/yard';

/** the test's floor is round 0, 0 at a height of 50, and the city's room is not */ const Y = 50, DOWN = 250 - Y, its = roundOf(Y), round = { ...its, mid: { x: 0, y: Y, z: 0 }, doors: its.doors.map((d) => ({ ...d, at: { x: d.at.x - ROOM.x, y: Y, z: d.at.z - ROOM.z } })) }, NAILED = [2, 5, 8, 11];
async function room(o: { nailed?: readonly number[]; alone?: boolean; seed?: number } = {}) {
  const r = await yard({ level: 18, seed: o.seed ?? 7, boxes: [...makSolids().map((w) => ({ ...w, x: w.x - ROOM.x, y: w.y - DOWN, z: w.z - ROOM.z }))], at: { x: 1.9, y: Y + .05, z: 0 } }), said: (MakEvent & { t: number })[] = [];
  const { foe, mak } = makIn(r.fight, 18, { round, nailed: o.nailed, alone: o.alone, from: { at: { x: 0, y: Y + .05, z: 0 }, facing: Math.PI / 2 }, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake(); return { r, foe, mak, said, of: (type: MakEvent['type']) => said.filter((e) => e.type === type) };
}
describe('Mak in his round room', () => {
  it('has a mark in the middle, and a way in outside the wall', () => { const { mak, 'mak-in': out } = card.spots; expect(Math.hypot(mak!.at.x - ROOM.x, mak!.at.z - ROOM.z)).toBeLessThan(.1); expect(Math.hypot(out!.at.x - ROOM.x, out!.at.z - ROOM.z)).toBeGreaterThan(ROOM.r + .6); expect(Object.keys(crews.mak)).toEqual(['after', 'nailed', 'alone', 'bow']); });
  it('goes out by a door first, and then it begins', async () => { const y = await room(); y.r.run(6, () => y.of('in').length > 0); expect(y.said.slice(0, 3).map((e) => e.type)).toEqual(['out', 'draught', 'in']); expect(y.of('out')[0]!.t).toBeGreaterThan(.3); });
  it('never comes by one that is nailed up, and a wedge still shuts what is left of three', async () => {
    const y = await room({ nailed: NAILED }); y.r.run(40, () => { y.r.fighter.hp = y.r.fighter.maxHp; return false; }); const by = y.of('in').map((e) => (e as { door: number }).door); expect(by.length).toBeGreaterThan(5); for (const n of by) expect(NAILED).not.toContain(n);
    y.mak.does({ group: 1, does: 'wedge' }); expect([3, 4, 5].map((n) => y.mak.shut(n))).toEqual([true, true, true]); expect([12, 1].map((n) => y.mak.shut(n))).toEqual([false, false]);
  });
  it('stays in his room when the hero runs out of it, and waits there', async () => {
    const y = await room(), far = (): number => Math.hypot(y.foe.pos.x, y.foe.pos.z); y.r.run(12, () => { y.r.fighter.hp = y.r.fighter.maxHp; return y.mak.state === 'in' && far() < 3.4; }); let out = 0;
    y.r.run(8, () => { y.r.hero.teleport({ x: 9, y: Y + .05, z: 0 }); out = Math.max(out, far()); return false; }); expect(y.foe.alive).toBe(true); expect(out).toBeLessThan(ROOM.r + 1.6); expect(y.mak.state).toBe('behind');
    const n = y.of('in').length; y.r.hero.teleport({ x: 1.9, y: Y + .05, z: 0 }); y.r.run(5, () => { y.r.fighter.hp = y.r.fighter.maxHp; return false; }); expect(y.of('in').length).toBeGreaterThan(n);
  });
  it('lets nobody out through ten of the twelve while they fight, and through the east one always', async () => {
    const y = await room(); y.r.run(.2, () => false); for (const { n, at: { x, z } } of round.doors) { const k = .7, from = { x: x * k, y: Y + .05, z: z * k }; y.r.hero.teleport(from); y.r.run(1.2, () => { y.r.to(x * 1.6, z * 1.6); y.r.fighter.hp = y.r.fighter.maxHp; return false; }); const d = Math.hypot(y.r.hero.pos.x, y.r.hero.pos.z); if (n === 7) expect(d, `door ${n}`).toBeGreaterThan(5); else expect(d, `door ${n}`).toBeLessThan(4.7); }
  }, 30_000);
  it('is beaten by the player who misses one sign in three and shuts doors', async () => {
    let won = 0; const how: string[] = [];
    for (const seed of [3, 7, 11, 19]) for (const help of [false, true]) {
      const y = await room({ seed, ...(help ? { nailed: NAILED, alone: true } : {}) }), { r, mak, foe } = y, t0 = r.fight.time; r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true }); let hold = 0; const sill = (g: number) => round.doors[round.sills[g]! - 1]!.at, far = (g: number) => Math.hypot(sill(g).x - r.hero.pos.x, sill(g).z - r.hero.pos.z);
      r.run(240, () => {
        if (r.fight.time - t0 > 4 && !mak.here && mak.part < 3) { const g = [0, 1, 2, 3].filter((k) => !mak.held.has(k)).sort((a, b) => far(a) - far(b)), to = mak.tapping >= 0 ? mak.tapping : mak.left > 0 ? g[0]! : -1; if (to >= 0) { r.to(sill(to).x, sill(to).z); const q = mak.offer(); if (q?.group === to && (hold += 1 / 60) > .35) { hold = 0; mak.does(q); } } }
        return !foe.alive || foe.yielded || r.fighter.down;
      });
      const w = foe.yielded || !foe.alive; expect(r.fight.time - t0, 'nobody is beaten in no time').toBeGreaterThan(20); if (w && !help) won++; how.push(`${help ? 'helped' : 'alone'} ${w ? 'won' : 'lost'} ${Math.round(r.fight.time - t0)} s, ${Math.round(r.fighter.hp / r.fighter.maxHp * 100)}%`);
    }
    console.log(`MAK in the city: ${how.join(' | ')}`); expect(won).toBeGreaterThanOrEqual(2);
  }, 120_000);
});
