import { describe, expect, it } from 'vitest';
import { chase } from '../../src/districts/the-well/basket';
import { along, asks, Chase, type ChaseAt } from '../../src/life/chase';

const at = (x: number, y = 0) => ({ x, y, z: 0 }), look = () => Promise.reject(new Error('not here'));
const C: ChaseAt = { id: 'c', name: 'C', word: 'Go', rival: 'It', each: true, prize: 'step-boots', start: at(0), facing: 0, way: [at(0, 3), at(10, 3), at(40, 3)], goals: [{ id: 'a', name: 'A', at: at(10), r: 1, on: 1 }, { id: 'b', name: 'B', at: at(40), r: 1, on: 2 }], medals: { gold: 4, silver: 8, bronze: 16 }, look };
const begins = (best?: number) => { const saved = { best: (best ? { c: best } : {}) as Record<string, number>, paid: {} as Record<string, number>, splits: {} as Record<string, number[]> }, earner = { person: { level: 2 }, errand: () => ({ xp: 7, coins: 3 }), take: (p: object) => p }; return { saved, q: (c = C) => new Chase(c, saved, earner as never, { day: () => 1 } as never) }; };

describe('a race against a rival beside him', () => {
  it('is won by being first everywhere, and pays every medal he was fast enough for', () => { const { q, saved } = begins(), c = q(); c.tick(2, at(0)); expect(c.t).toBe(0); expect(c.tick(3, at(10))).toBe('goal'); c.tick(3, at(40)); expect(c.over).toMatchObject({ time: 6, medal: 'silver', fresh: ['bronze', 'silver'] }); expect(saved.best.c).toBe(6); });
  it('is lost at the first place where the rival is before him, or only at the end where that is the rule', () => {
    const a = begins().q(); a.tick(4.1, at(5)); expect(a.lost?.id).toBe('a'); expect(a.over).toBeNull();
    const b = begins().q({ ...C, each: false }); b.tick(4.1, at(5)); expect(b.lost).toBeNull(); b.tick(1, at(10)); b.tick(12, at(30)); expect(b.lost?.id).toBe('b');
  });
  it('gets a faster rival with every medal, and his own best once he has gold', () => { expect(asks(C, undefined)).toBe('bronze'); expect(asks(C, 7)).toBe('gold'); expect(asks(C, 3.5)).toBeNull(); expect(begins(3.5).q().secs).toBe(3.5); expect(begins(12).q().secs).toBe(8); });
  it('moves the rival evenly along its way, to the very end and no farther', () => { const q = begins().q(); expect(q.rival(0).at).toEqual(at(0, 3)); expect(q.rival(8).at.x).toBeCloseTo(20); expect(q.rival(16).at.x).toBeCloseTo(40); expect(q.rival(99).at.x).toBeCloseTo(40); });
});
describe("The Well's basket", () => {
  it('passes each place where he has to be, near enough to be seen there, and in their order', () => { let was = -1; for (const g of chase.goals) { const p = chase.way[g.on]!; expect(Math.hypot(p.x - g.at.x, p.z - g.at.z), g.id).toBeLessThan(4); expect(g.on).toBeGreaterThan(was); was = g.on; } expect(was).toBe(chase.way.length - 1); });
  it('has a way of a sensible length, without a leap', () => { const far = along(chase.way); expect(far.at(-1)).toBeGreaterThan(70); expect(far.at(-1)).toBeLessThan(140); far.forEach((m, i) => { if (i) expect(m - far[i - 1]!).toBeLessThan(26); }); });
});
