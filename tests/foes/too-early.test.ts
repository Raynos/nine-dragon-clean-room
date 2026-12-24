// A page opened straight in a mission's fight puts its men in before the floor or the ways on foot are there. Each fell, or landed where no foot goes, and counted as lost,
// though nobody had beaten him: Brother Shek was nowhere, and the fight had no end (24 December 2026).
import { expect, it, vi } from 'vitest';
import type { Nav } from '../../src/foes/nav';
import { ring } from '../combat/ring';

const none: Nav['nearest'] = () => null;
async function open() {
  const r = await ring({ level: 6 }), { fight, hero } = r, kills = (): number => r.log.filter((e) => e.type === 'kill').length;
  return { r, fight, hero, kills, at: { x: hero.pos.x + 2, y: hero.pos.y, z: hero.pos.z - 6 } };
}
it('a mission\u2019s man waits at his place while there is no way on foot, and fights once there is', async () => {
  const { r, fight, at, kills } = await open(), nav = fight.nav as { nearest: Nav['nearest'] }, nearest = nav.nearest.bind(fight.nav); nav.nearest = none;
  const foe = fight.spawn('cleaver_boy', 6, at, { committed: true }); foe.wake(); r.run(2.5); expect(foe.alive).toBe(true); expect(kills()).toBe(0); expect(Math.hypot(foe.pos.x - at.x, foe.pos.z - at.z)).toBeLessThan(0.3);
  nav.nearest = nearest; expect(r.run(8, () => foe.awake && Math.hypot(foe.pos.x - fight.hero.pos.x, foe.pos.z - fight.hero.pos.z) < 3)).toBe(true);
}, 60_000);
it('and while there is no floor under him', async () => {
  const { r, fight, at, kills } = await open(), high = { ...at, y: at.y, x: at.x + 200 }, foe = fight.spawn('cleaver_boy', 6, high, { committed: true }); foe.wake(); r.run(6); expect(foe.alive).toBe(true); expect(kills()).toBe(0); expect(foe.pos.y).toBeGreaterThan(at.y - 13);
  /* (it never comes: he hangs over a drop) */ const said = vi.spyOn(console, 'warn').mockImplementation(() => undefined); expect(r.run(10, () => Math.hypot(foe.pos.x - fight.hero.pos.x, foe.pos.z - fight.hero.pos.z) < 3)).toBe(true); said.mockRestore();
}, 60_000);
it('if the ways he was given know no floor at his place, he gets the floor round him after 3 s, and comes', async () => {
  const { r, fight, hero, at, kills } = await open(), foe = fight.spawn('cleaver_boy', 6, at, { committed: true, nav: { nearest: none, path: () => null, lineClear: () => false } as unknown as Nav }); foe.wake(); r.run(2.5); expect(foe.waitsForGround).toBe(true);
  expect(r.run(6, () => Math.hypot(foe.pos.x - hero.pos.x, foe.pos.z - hero.pos.z) < 2.5)).toBe(true); expect(foe.alive).toBe(true); expect(foe.waitsForGround).toBe(false); expect(kills()).toBe(0);
}, 60_000);
it('a gang\u2019s man, and one who was struck, are lost as before', async () => {
  const { r, fight, at } = await open(), a = fight.spawn('cleaver_boy', 6, { ...at, x: at.x + 200 }, { committed: true, den: 'some' }), b = fight.spawn('cleaver_boy', 6, { ...at, x: at.x + 204 }, { committed: true }); b.hurtAt = 0;
  expect(r.run(12, () => !a.alive && !b.alive)).toBe(true);
}, 60_000);
