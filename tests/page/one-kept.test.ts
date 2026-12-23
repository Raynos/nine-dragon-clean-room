import { expect, it, vi } from 'vitest';
import { noCanvas } from '../one/no-canvas';

noCanvas();
const { KeptPlaces, most, single, standIn, watches } = await import('../../pages/one/kept'), { Physics, G_PLATFORM } = await import('../../src/core/physics');
type Game = Parameters<typeof standIn>[0];

/** a place with one neighbour, as far as the shelf of places sees it */
const place = (id: string, log: string[]) => {
  const people = [{ stop: () => log.push(`${id}: people go`) }];
  return standIn({ id, start: { at: { x: 0, y: 0, z: 0 }, facing: 0 }, parts: {}, drift: { gone: 5, speed: 9, to: 9 }, view: { stop: () => log.push(`${id}: walls go`) }, rests: () => { log.push(`${id} rests`); return { people, armed: false, solid: { from: null, which: [] } }; } } as unknown as Game);
};

it('gives a place back as he left it, once', () => {
  const log: string[] = [], kept = new KeptPlaces(); kept.puts('street', place('street', log)); expect(log).toEqual(['street rests']);
  const had = kept.takes('street')!; expect([had.id, had.armed, had.people.length, had.drift.gone]).toEqual(['street', false, 1, 0]); expect(kept.takes('street')).toBeNull(); expect(log).toEqual(['street rests']);
});
it('keeps two, and lets the one go that he left longest ago', () => {
  const log: string[] = [], kept = new KeptPlaces(); for (const id of ['street', 'market', 'roof']) kept.puts(id, place(id, log));
  expect(kept.size).toBe(2); expect(log.filter((x) => x.endsWith('go'))).toEqual(['street: people go', 'street: walls go']);
  log.length = 0; kept.frees(); expect(log).toEqual(['market: people go', 'market: walls go']); expect(kept.takes('roof')).not.toBeNull(); kept.frees(); expect(kept.size).toBe(0);
});
it('keeps none where there is little memory', () => {
  expect([most(true, 8), most(false, 4), most(false, 8), most(false, undefined)]).toEqual([0, 0, 2, 2]); const log: string[] = [], kept = new KeptPlaces(0); kept.puts('street', place('street', log)); expect(kept.size).toBe(0); expect(log).toEqual(['street rests', 'street: people go', 'street: walls go']);
});
it('gives a place up after five minutes, but not in a fight, and not if he has been back', () => {
  vi.useFakeTimers(); try {
    const log: string[] = [], kept = new KeptPlaces(2, () => calm); let calm = true; kept.puts('street', place('street', log)); vi.advanceTimersByTime(299e3); expect(kept.size).toBe(1); calm = false; vi.advanceTimersByTime(20e3); expect(kept.size).toBe(1);
    calm = true; vi.advanceTimersByTime(5e3); expect(kept.size).toBe(0); expect(log).toEqual(['street rests', 'street: people go', 'street: walls go']);
    log.length = 0; kept.puts('market', place('market', log)); vi.advanceTimersByTime(200e3); kept.takes('market'); kept.puts('market', place('market', log)); vi.advanceTimersByTime(200e3); expect(kept.size).toBe(1); expect(log).toEqual(['market rests', 'market rests']);
  } finally { vi.useRealTimers(); }
});
it('stands in for whichever game is played there now, for asking, telling and calling', () => {
  const game = (hp: number) => ({ hp, armed: true, hurt(this: { hp: number }) { return --this.hp; } }) as unknown as Game, a = game(10), b = game(50), stand = standIn(a), g = stand.game as unknown as { hp: number; armed: boolean; hurt(): number };
  expect(g.hurt()).toBe(9); stand.turns(b); expect(g.hp).toBe(50); expect(g.hurt()).toBe(49); g.armed = false; expect((b as unknown as typeof g).armed).toBe(false); expect((a as unknown as typeof g).armed).toBe(true); expect('hp' in g).toBe(true);
});
it('knows that a place stands, whichever of its pictures it is', () => { const kept = new KeptPlaces(); kept.puts('street/roofs', place('street', [])); expect([kept.has('street'), kept.has('str'), kept.has('market')]).toEqual([true, false, false]); });
it('brings the doors and cupboards of a place into its next world, and they go on by their old names', async () => {
  const worlds = await Promise.all([1, 2, 3].map(() => Physics.create())), door = worlds[0]!.platform([{ x: 0, y: 1.45, z: 0, hx: 1.15, hy: 1.45, hz: 0.06 }]); worlds[0]!.movePlatform(door, 2, 0, -3);
  const free = (w: InstanceType<typeof Physics>): number => { w.world.step(); return w.sweepBall(0.2, 2, 1, 0, 0, 0, -1, 9, G_PLATFORM); }, shut = free(worlds[0]!); expect(shut).toBeLessThan(3); expect(free(worlds[1]!)).toBe(9);
  worlds[1]!.carries(worlds[0]!, [door]); expect(free(worlds[1]!)).toBeCloseTo(shut, 3); worlds[2]!.carries(worlds[1]!, worlds[1]!.platforms.keys()); expect(free(worlds[2]!)).toBeCloseTo(shut, 3);
  worlds[2]!.movePlatform(door, 0, -900, 0); expect(free(worlds[2]!)).toBe(9);
});
it('lets the places go when the graphics card is full, and opens again when it is gone, one place at a time from then on', () => {
  const shelf: Record<string, string> = {}; vi.stubGlobal('sessionStorage', { getItem: (k: string) => shelf[k] ?? null, setItem: (k: string, v: string) => { shelf[k] = v; } });
  class GPUOutOfMemoryError {} const device = new EventTarget(), log: string[] = [], r = { onDeviceLost(_: { reason?: string | null }) { log.push('said'); }, backend: { device } }, fails = (error: object) => device.dispatchEvent(Object.assign(new Event('uncapturederror'), { error }));
  watches(r, { full: () => log.push('full'), lost: (again) => log.push(`lost ${again}`) }); fails(new TypeError()); r.onDeviceLost({ reason: 'destroyed' }); expect([log.join(), single()]).toEqual(['said', false]);
  r.onDeviceLost({ reason: 'unknown' }); fails(new GPUOutOfMemoryError()); r.onDeviceLost({}); expect(log).toEqual(['said', 'said', 'lost false', 'full', 'said', 'lost true']); expect(single()).toBe(true); vi.unstubAllGlobals();
});
