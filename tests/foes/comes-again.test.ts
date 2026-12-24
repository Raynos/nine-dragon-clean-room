// Whoever was sent for this fight comes again after he has beaten the hero, by himself and with his wounds. He goes home then and rests 3 s, and in that time
// nobody could wake him: the Rail King slept on, and the fight never ended (23 December 2026). And whoever is cut off from him and from home for 12 s counts as beaten.
import { expect, it } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import { ring } from '../combat/ring';

async function lost(committed: boolean): Promise<{ foe: Foe; runs: (secs: number) => void; up: () => void }> {
  const r = await ring({ level: 6 }), { fight, fighter, hero } = r, foe = fight.spawn('cleaver_boy', 6, { x: hero.pos.x + 1.5, y: hero.pos.y, z: hero.pos.z - 1.5 }, { committed }); foe.wake(); foe.hp = Math.round(foe.maxHp / 2);
  const runs = (secs: number): void => { for (let i = 0; i < secs * 60; i++) { r.hand.now += 1 / 60; fight.tick(r.hand, r.look); } }; runs(0.5); expect(foe.awake).toBe(true); fighter.alive = false; for (let i = 0; i < 40 && foe.awake; i++) runs(0.1); expect(foe.awake).toBe(false);
  return { foe, runs, up: () => { fighter.revive(); } };
}
it('comes again by himself once the hero stands, with his wounds', async () => {
  const { foe, runs, up } = await lost(true); runs(8); expect(foe.awake, 'while he lies there').toBe(false); up(); runs(0.2); expect(foe.awake).toBe(true); expect(foe.hp).toBeLessThan(foe.maxHp * 0.6);
});
it('hears whoever wakes him while he rests, as soon as he has', async () => {
  const { foe, runs, up } = await lost(true); up(); foe.wake(); expect(foe.awake).toBe(false); runs(4.5); expect(foe.awake).toBe(true);
});
it('a man of the street stays at home, whole again', async () => {
  const { foe } = await lost(false); expect(foe.awake).toBe(false); expect((foe as unknown as { again: boolean }).again).toBe(false);
});
/** a pillar 8 m high and 3 m wide, 8 m before him: nobody walks up it, and a foe steps down 5 m at most */ const PILLAR = { x: 0, y: 54, z: -8, hx: 1.5, hy: 4, hz: 1.5 };
it('whoever was sent and is cut off from the hero and from home counts as beaten after 12 s', async () => {
  const r = await ring({ level: 6, boxes: [PILLAR] }), foe = r.fight.spawn('cleaver_boy', 6, { x: 0, y: 50, z: -4 }, { committed: true }); foe.wake(); foe.pos.x = 0; foe.pos.y = 58.05; foe.pos.z = -8;
  expect(r.run(8, () => !foe.alive), 'not at once').toBe(false); expect(r.run(12, () => !foe.alive)).toBe(true); expect(r.log.filter((e) => e.type === 'kill').map((e) => (e as { credited?: boolean }).credited)).toEqual([true]);
}, 60_000);
it('but the hero on a roof wins nothing by waiting there', async () => {
  const r = await ring({ level: 6, boxes: [PILLAR] }), foe = r.fight.spawn('cleaver_boy', 6, { x: 0, y: 50, z: -4 }, { committed: true }); foe.wake(); r.hero.teleport({ x: 0, y: 58.05, z: -8 }); expect(r.run(30, () => !foe.alive)).toBe(false); expect(foe.awake).toBe(true);
}, 60_000);
