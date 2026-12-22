// Mission 6 over a closed page: what he did with the stair and the cart, the beat he was in, and that the mission is over. The beats end at once here; the save is the real one.
import { describe, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { M6 } from '../../src/one/m6/beats';
import { stairOf } from '../../src/one/m6/more';
import { Run } from '../../src/one/run';
import { Keeper } from '../../src/zone/keeper';
import { City, Visit } from '../../src/zone/visit';

const shelf = (): Storage => { const m = new Map<string, string>(); return { get length() { return m.size; }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
/** the page opened on that shelf: the mission begins, or goes on, and is played until `until`. The page is then gone without a word: only what the keeper wrote by itself is left */
async function opens(s: Storage, until: string | null, how: { stair: string; cart: string } = { stair: 'clear', cart: 'lifted' }) {
  const visit = new Visit(new City(s), s), keeper = new Keeper(visit, null), { quests } = visit, does: Record<string, () => void> = { free: () => quests.mark('m6', 'stair', how.stair), cart: () => quests.mark('m6', 'cart', how.cart) };
  const run = new Run('m6', M6, { visit, keeper, places: Object.fromEntries([...new Set(M6.map((b) => b.place))].map((id) => [id, async () => ({ stop() {} })])), starts: Object.fromEntries(M6.map((b) => [b.id, () => ({ tick() { does[b.id]?.(); return 'done' as const; }, stop() {} })])) });
  run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin(); const from = run.over ? null : run.beat.id;
  for (let i = 0; i < 500 && !run.over && run.beat.id !== until; i++) { await new Promise((r) => { setTimeout(r); }); run.tick(1 / 60); keeper.tick(1 / 60); }
  return { quests, run, from, chose: (name: string) => quests.chose('m6', name) };
}

describe('the save of One More Cut', () => {
  it.each([['blocked', 'cut'], ['clear', 'lifted'], ['blocked', 'lifted'], ['clear', 'cut']])('has the stair %s and the cart %s when the page is opened again, and goes on in the same beat', async (stair, cart) => {
    const s = shelf(); expect((await opens(s, 'open-room', { stair, cart })).run.beat.id).toBe('open-room');
    const later = await opens(s, 'theatre', { stair: 'nothing', cart: 'nothing' }); expect(later.from).toBe('open-room'); expect([later.chose('stair'), later.chose('cart')]).toEqual([stair, cart]);
    expect(stairOf({ chose: later.chose } as unknown as Game)).toBe(stair); expect(later.quests.done('m6')).toBe(false);
  });
  it('says that the mission is done, once it is, and keeps both choices after that', async () => {
    const s = shelf(); expect((await opens(s, null, { stair: 'blocked', cart: 'cut' })).run.over).toBe(true);
    const after = await opens(s, null); expect(after.run.over).toBe(true); expect(after.from).toBe(null); expect(after.quests.done('m6')).toBe(true); expect([after.chose('stair'), after.chose('cart')]).toEqual(['blocked', 'cut']);
  });
});
