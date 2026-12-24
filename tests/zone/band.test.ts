import { describe, expect, it } from 'vitest';
import { send } from '../../src/foes/kinds';
import { quits } from '../../src/foes/mind';
import type { Shelf } from '../../src/zone/saves';
import { Band } from '../../src/zone/stories/band';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(visit = new Visit(new City(shelf()), shelf())) {
  const r = await ring({ level: 3 }), h = r.hero.pos, floor = { ...h }, t = { o: { game: { hero: r.hero, fight: r.fight }, fight: r.fight, visit, soon() {} } } as unknown as Tools;
  const band = new Band(t, { foes: 'some-men', den: 'men', groups: [1, 2], near: 3, out: (p) => p.x < floor.x - 1, sends: (i, as) => send(r.fight, 'cleaver', 1, { x: floor.x + 4 + i, y: floor.y, z: floor.z }, as) });
  return { r, band, visit, fight: r.fight, hero: r.hero, floor, awake: () => band.men.map((f) => !!f?.awake) };
}
describe('the men of a side story', () => {
  it('begin when he is near, one group after the other, and let him go', async () => {
    const { band, hero, floor, awake } = await open(); band.tick(); band.tick(); expect(awake()).toEqual([false, false, false]); expect(band.count).toEqual({ have: 0, of: 3 });
    hero.teleport({ ...floor, x: floor.x + 1.5 }); band.tick(); expect(awake()).toEqual([true, false, false]); hero.teleport({ ...floor, x: floor.x - 2 }); band.tick(); expect(awake()).toEqual([false, false, false]);
  });
  it('stand by while others are on him, and not for one who runs about elsewhere', async () => {
    const { band, fight, hero, floor, awake } = await open(); band.tick(); const other = send(fight, 'cleaver', 1, { x: floor.x + 2, y: floor.y, z: floor.z }); other.wake(); hero.teleport({ ...floor, x: floor.x + 1.5 }); band.tick(); expect(awake()).toEqual([false, false, false]);
    other.pos.x = floor.x + 20; band.tick(); expect(awake()).toEqual([true, false, false]);
  });
  it('fight on quiet ground too, where a gang of the street gives up', async () => {
    const { r, band, fight, hero, floor, awake } = await open(); fight.dens.quiet = () => true; hero.teleport({ ...floor, x: floor.x + 1.5 }); const other = send(fight, 'cleaver', 1, { x: floor.x + 30, y: floor.y, z: floor.z }); other.wake();
    for (let i = 0; i < 30; i++) { band.tick(); r.tick(); } expect(other.awake).toBe(false); expect(awake()).toEqual([true, false, false]);
  });
  it('stay beaten, and the others are whole again when he comes back from a defeat', async () => {
    const { band, visit, fight, hero, floor, awake } = await open(); band.tick(); hero.teleport({ ...floor, x: floor.x + 1.5 }); band.tick(); const [first, second] = band.men; (first as unknown as { st: string }).st = 'dead'; band.tick(); expect(band.left).toEqual([1, 2]); expect(visit.won.fallen['some-men']).toEqual([0]); hero.teleport({ ...floor, x: floor.x + 2.5 }); band.tick(); expect(awake().slice(1)).toEqual([true, true]);
    (fight.fighter as unknown as { hp: number }).hp = 0; Object.defineProperty(fight.fighter, 'down', { value: true, configurable: true }); band.tick(); Object.defineProperty(fight.fighter, 'down', { value: false, configurable: true }); hero.teleport(floor); band.tick(); band.tick();
    expect(band.men[1]).not.toBe(second); expect(awake().slice(1)).toEqual([false, false]);
  });
  it('come again when the ground was not in yet: whoever is lost by himself is beaten by nobody', async () => {
    const { r, band, visit, fight } = await open(), { phys } = fight, below = phys.below.bind(phys); phys.below = () => null; for (let i = 0; i < 20; i++) { band.tick(); r.tick(); } expect(band.men).toEqual([null, null, null]); expect(fight.foes).toHaveLength(0);
    phys.below = below; for (let i = 0; i < 40; i++) { band.tick(); r.tick(); } expect(fight.foes).toHaveLength(3); const [first] = band.men;
    first!.pos.y = -400; for (let i = 0; i < 3; i++) { r.tick(); band.tick(); } expect(first!.alive).toBe(false); expect(visit.won.fallen['some-men'] ?? []).toEqual([]); for (let i = 0; i < 3; i++) band.tick(); expect(band.men[0]).not.toBe(first); expect(band.men[0]?.alive).toBe(true); band.end();
  });
  it('count who gives up as beaten, and nobody comes in his place once he has walked off', async () => {
    const { band, visit, fight, hero, floor } = await open(); band.tick(); hero.teleport({ ...floor, x: floor.x + 1.5 }); band.tick(); const first = band.men[0]!; quits(first); band.tick();
    expect(band.left).toEqual([1, 2]); expect(visit.won.fallen['some-men']).toEqual([0]); fight.remove(first); band.tick(); expect(band.men[0]).toBe(first); expect(band.count.have).toBe(1);
  });
});
