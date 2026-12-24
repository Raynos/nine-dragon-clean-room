import { describe, expect, it, vi } from 'vitest';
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
    first!.pos.y = -400; for (let i = 0; i < 3; i++) { r.tick(); band.tick(); } expect(first!.alive).toBe(false); expect(visit.won.fallen['some-men'] ?? []).toEqual([]); for (let i = 0; i < 40; i++) { r.tick(); band.tick(); } expect(band.men[0]).not.toBe(first); expect(band.men[0]?.alive).toBe(true); band.end();
  });
  it('are not put in before there is a way on foot at their place, though the floor is there already, nor for somebody far off, and go again once he is', async () => {
    const { r, band, fight, hero, floor } = await open(), nav = fight.nav as { nearest: (typeof fight.nav)['nearest'] }, nearest = nav.nearest.bind(fight.nav); let most = 0; const goes = (n: number): void => { for (let i = 0; i < n; i++) { band.tick(); most = Math.max(most, fight.foes.length); r.tick(); } };
    nav.nearest = () => null; goes(300); expect(most).toBe(0); expect(band.men).toEqual([null, null, null]); nav.nearest = nearest; goes(60); expect(fight.foes).toHaveLength(3); expect(most).toBe(3);
    const at = { ...hero.pos }, off = (m: number): void => { Object.assign(hero.pos, floor, { x: floor.x - m }); }; for (const [m, n] of [[70, 3], [95, 0], [70, 0]] as const) { for (let i = 0; i < 40; i++) { off(m); band.tick(); } expect(fight.foes).toHaveLength(n); } Object.assign(hero.pos, at); goes(60); expect(fight.foes).toHaveLength(3); band.end();
  });
  it('come only every ten seconds once three in a row were lost whom nobody had struck, and the log says so once', async () => {
    const { r, band, fight } = await open(), said = vi.spyOn(console, 'warn').mockImplementation(() => undefined); let put = 0, most = 0; const spawn = fight.spawn.bind(fight); fight.spawn = (...a: Parameters<typeof spawn>) => { put++; return spawn(...a); };
    for (let i = 0; i < 60 * 30; i++) { band.tick(); most = Math.max(most, fight.foes.length); for (const f of band.men) if (f?.alive) f.pos.y = -400; r.tick(); } expect(most).toBeLessThanOrEqual(6); expect(put).toBeLessThan(30); expect(said).toHaveBeenCalledTimes(1); said.mockRestore(); band.end();
  });
  it('count who gives up as beaten, and nobody comes in his place once he has walked off', async () => {
    const { band, visit, fight, hero, floor } = await open(); band.tick(); hero.teleport({ ...floor, x: floor.x + 1.5 }); band.tick(); const first = band.men[0]!; quits(first); band.tick();
    expect(band.left).toEqual([1, 2]); expect(visit.won.fallen['some-men']).toEqual([0]); fight.remove(first); band.tick(); expect(band.men[0]).toBe(first); expect(band.count.have).toBe(1);
  });
});
