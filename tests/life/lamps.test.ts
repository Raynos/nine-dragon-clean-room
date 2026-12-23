import { describe, expect, it } from 'vitest';
import { lamps, lampsNow } from '../../src/districts/red-door/lamps';
import { IDLE } from '../../src/life/dash';
import { Lighting, NEAR, type LampsAt } from '../../src/life/lamps';

const at = (x: number, y = 0): { x: number; y: number; z: number } => ({ x, y, z: 0 });
const R: LampsAt = { id: 'r', name: 'R', word: 'Go', start: at(0), facing: 0, prize: 'step-boots', medals: { gold: 3, silver: 5, bronze: 9 }, lamps: [{ id: 'a', at: at(10), arm: 0 }, { id: 'b', at: at(20), arm: 0 }, { id: 'c', at: at(10, 5), arm: 0 }] };
const begins = () => { const saved = { best: {} as Record<string, number>, paid: {} as Record<string, number>, splits: {} as Record<string, number[]> }, earner = { person: { level: 2 }, errand: () => ({ xp: 7, coins: 3 }), take: (p: { xp: number; coins: number }) => p }; return { saved, go: (day = 1) => new Lighting(R, saved, earner as never, { day: () => day } as never) }; };
/** he is at each of these places for that long */
const goes = (q: Lighting, way: readonly (readonly [x: number, y: number])[], each = 1): (number | null)[] => way.map(([x, y]) => q.tick(each, at(x, y)));

describe('lamps against the clock', () => {
  it('are lit in any order, each once, and never from another floor', () => {
    const { go } = begins(), q = go(); expect(goes(q, [[0, 0], [20, 0], [20, 0], [10, 0], [10, 5]])).toEqual([null, 1, null, 0, 2]); expect(q.over?.time).toBe(4); expect(q.over?.medal).toBe('silver'); expect(q.splits).toEqual([1, 3, 4]);
  });
  it('start the clock only when he moves off, and are given up after half a minute without one', () => {
    const q = begins().go(); goes(q, [[0, 0], [0.3, 0]], 60); expect(q.t).toBe(0); goes(q, [[5, 0]], IDLE + 1); expect(q.left).toBe(true); expect(q.over).toBeNull();
  });
  it('pay each medal once, then a little once a day, and keep only a better time', () => {
    const { go, saved } = begins(), slow = go(), way = [[20, 0], [10, 0], [10, 5]] as const; goes(slow, way, 1.5); expect(slow.over).toMatchObject({ medal: 'silver', fresh: ['bronze', 'silver'], coins: 6 });
    const fast = go(); goes(fast, way, 0.9); expect(fast.over).toMatchObject({ medal: 'gold', fresh: ['gold'], best: true, coins: 3 }); const again = go(); goes(again, way, 1); expect(again.over).toMatchObject({ best: false, coins: 0 }); expect(saved.best.r).toBeCloseTo(2.7);
    const next = go(2); goes(next, way, 1); expect(next.over!.coins).toBeGreaterThan(0); expect(next.over!.xp).toBe(0);
  });
});
describe("Red Door's lamps", () => {
  it('are six or seven, far enough from one another and from the start, and none is lit by the way', () => {
    for (const r of lamps) { expect(r.lamps.length).toBeGreaterThan(5); const all = [{ id: 'start', at: r.start }, ...r.lamps]; for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${r.id}: ${a.id} and ${b.id}`).toBeGreaterThan(NEAR * 2); }
  });
  it('are others once the theatre lies there, with a best time of their own', () => { expect(lampsNow(false)[0]!.id).not.toBe(lampsNow(true)[0]!.id); expect(new Set(lamps.map((r) => r.id)).size).toBe(lamps.length); });
});
