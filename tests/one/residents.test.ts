import { describe, expect, it } from 'vitest';
import { RESIDENTS, roster, TABLE } from '../../src/one/residents';

describe('the people of a house', () => {
  it('are ten different ones, none of whom wears a straw hat indoors', () => {
    const all = roster(RESIDENTS); expect(new Set(all.map((o) => o.key)).size).toBe(10);
    expect(new Set(all.map((o) => `${o.params?.height}/${o.params?.build}/${o.params?.age}`)).size).toBe(10); for (const o of all) expect(o.outfit.hat).toBeNull();
  });
  it('has two old ladies, a man and a girl for the table', () => {
    const four = roster(TABLE).map((o) => o.params!); expect(four.map((p) => p.sex)).toEqual([1, 1, 0, 1]); expect(four.filter((p) => p.age! > 70)).toHaveLength(2); expect(four[3].age).toBeLessThan(30);
  });
  it('keeps the children small', () => { for (const o of roster(['boy', 'sister'])) expect(o.params!.height).toBeLessThan(1.4); });
});
