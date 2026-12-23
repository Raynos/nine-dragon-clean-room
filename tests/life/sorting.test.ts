import { describe, expect, it } from 'vitest';
import { MARKS, READY, Sorting, WRONG, heap } from '../../src/life/sorting';
import { post } from '../../src/districts/letter-walk/sorting';
import { solids } from '../../src/districts/letter-walk/plan';
import type { Earner } from '../../src/zone/earn';
import type { Races } from '../../src/zone/parts/races';

const dice = (seed: number) => (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fresh = (seed = 7, saved = { best: {}, splits: {}, paid: {} } as unknown as Races) => ({ saved, q: new Sorting(post, saved, { errand: () => ({ xp: 5, coins: 3 }), take: (w: { xp: number; coins: number }) => w, person: { level: 9 } } as unknown as Earner, { day: () => 1 } as never, dice(seed)) });
/** puts every letter right, one after `s` seconds */
const all = (q: Sorting, s: number): void => { for (let i = 0; i < 60 && q.letter; i++) { for (let t = 0; t < s * 60; t++) q.tick(1 / 60); q.put(q.boxes.indexOf(q.letter.mark)); } };
describe('sorting the post', () => {
  it('deals each drawing to one box, and each as often as any other in the heap, never twice running', () => {
    for (let s = 1; s < 40; s++) { const { q } = fresh(s); expect([...q.boxes].sort()).toEqual([...MARKS].sort()); const h = heap(18, dice(s)); for (const m of MARKS) expect(h.filter((l) => l.mark === m)).toHaveLength(2); h.forEach((l, i) => i && expect(l.mark).not.toBe(h[i - 1]!.mark)); }
  });
  it('lets him look first, and begins with his first letter', () => { const { q } = fresh(); for (let i = 0; i < 60; i++) q.tick(1 / 60); expect(q.t).toBe(0); expect(q.going).toBe(false); q.put(q.boxes.indexOf(q.letter!.mark)); expect(q.going).toBe(true); expect(READY).toBeGreaterThan(1); });
  it('takes seconds for a wrong box and leaves the letter to him', () => { const { q } = fresh(), l = q.letter!, wrong = q.boxes.findIndex((m) => m !== l.mark); expect(q.put(wrong)).toBe('wrong'); expect(q.t).toBe(WRONG); expect(q.letter).toBe(l); expect(q.next).toBe(0); });
  it('pays a medal once, and keeps the best time', () => { const a = fresh(); all(a.q, 1); expect(a.q.over?.medal).toBe('gold'); expect(a.q.over?.coins).toBe(9); const b = fresh(9, a.saved); all(b.q, 1.4); expect(b.q.over?.best).toBe(false); expect(b.q.over?.fresh).toEqual([]); });
  it('is over after half a minute without a letter', () => { const { q } = fresh(); for (let i = 0; i < 60 * 40 && !q.left; i++) q.tick(1 / 60); expect(q.left).toBe(true); expect(q.put(0)).toBeNull(); });
  it('puts him on free floor beside the clerk', () => { const { start } = post; for (const s of solids()) { if (s.tone !== 'wall') continue; const a = 2 * Math.atan2(s.rot?.y ?? 0, s.rot?.w ?? 1), dx = start.x - s.x, dz = start.z - s.z, x = dx * Math.cos(a) - dz * Math.sin(a), z = dx * Math.sin(a) + dz * Math.cos(a); expect(Math.abs(x) < s.hx + .3 && Math.abs(z) < s.hz + .3 && Math.abs(start.y + 1 - s.y) < s.hy + .8, JSON.stringify(s)).toBe(false); } });
});
