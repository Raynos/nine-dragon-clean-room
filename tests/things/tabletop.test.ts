// What lies on the city's tables (src/things/tabletop.ts): on the top, inside its edge, by the table's number, and light
import { describe, expect, it } from 'vitest';
import { HIGH, isBare, laid, LEFT, left, LOOKS, sortOf, SORTS, tableTops } from '../../src/things/tabletop';

describe('what lies on a table', () => {
  it('lies on its top and doesn\'t reach over its edge', () => {
    for (let s = 0; s < SORTS; s++) for (const level of [0, 1] as const) { const g = laid(.7, s, level).tin!.build(); g.computeBoundingBox(); const { min, max } = g.boundingBox!; expect(min.y, `${s}`).toBeGreaterThan(-HIGH / 2 - .002); expect(max.y, `${s}`).toBeLessThan(HIGH / 2); expect(Math.max(-min.x, max.x), `${s}`).toBeLessThan(.3); expect(Math.max(-min.z, max.z), `${s}`).toBeLessThan(.36); expect(g.index!.count / 3, `${s}`).toBeLessThan(level ? 800 : 3500); }
  });
  it('nearly every fourth is almost bare, and never one where people sit', () => { const all = tableTops(), few = all.filter((t) => t.own === 'left on a table'); expect(few.length / all.length).toBeGreaterThan(.2); expect(few.length / all.length).toBeLessThan(.3); for (const t of few) { expect(isBare(t.no - 6_000_000)).toBe(true); expect([1, 3, 4]).toContain(sortOf(t.no) % LOOKS); }
    for (let s = 0; s < LEFT; s++) for (const level of [0, 1] as const) { const g = left(s, level).tin!.build(); g.computeBoundingBox(); const { min, max } = g.boundingBox!; expect(min.y).toBeGreaterThan(-HIGH / 2 - .002); expect(Math.max(-min.x, max.x)).toBeLessThan(.29); expect(Math.max(-min.z, max.z)).toBeLessThan(.35); expect(g.index!.count / 3).toBeLessThan(700); } });
  it('is one of ten sorts by the table\'s number, and the crowd\'s players keep their chess', () => { for (const no of [277825, 277931, 277626, 277185, 278783, 279226]) expect(sortOf(no) % LOOKS).toBe(2); expect(new Set(tableTops().map((t) => sortOf(t.no - 6_000_000))).size).toBe(SORTS); });
  it('there is something on every table of the city, each once, and it stands on no other thing\'s number', () => { const all = tableTops(); expect(all.length).toBe(1212); expect(new Set(all.map((t) => t.no)).size).toBe(1212); expect(Math.min(...all.map((t) => t.no))).toBeGreaterThan(5_999_999); for (const t of all) { expect(sortOf(t.no)).toBe(sortOf(t.no - 6_000_000)); expect(t.l).toBeGreaterThan(.5); expect(t.l).toBeLessThan(.85); } });
});
