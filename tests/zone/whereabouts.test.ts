// Where he stands when he opens the page again: his last calm step, and in a long chase a spot by the fight and not the stop he came by.
import { describe, expect, it } from 'vitest';
import { keptAt } from '../../src/zone/open/whereabouts';

const v = (x: number, z = 0, y = 0) => ({ x, y, z }), none = (): null => null;
describe('the place kept for him', () => {
  it('is every calm step', () => { expect(keptAt(v(3), v(0), [], none)).toEqual(v(3)); expect(keptAt(v(3), null, [], none)).toEqual(v(3)); });
  it('stays the last calm step while the men are awake and he is still near it', () => { expect(keptAt(v(20), v(0), [v(40)], none)).toBe(null); expect(keptAt(v(20), v(0), [v(21)], none)).toBe(null); });
  it('is where the fight has carried him, once that is far off', () => { expect(keptAt(v(194), v(0), [v(210)], none)).toEqual(v(194)); expect(keptAt(v(0, 0, 40), v(0), [v(30)], none)).toEqual(v(0, 0, 40)); expect(keptAt(v(5), null, [v(30)], none)).toEqual(v(5)); });
  it('is a few steps clear of the men, where there is floor', () => {
    const asked: number[] = [], beside = (p: { x: number }, from: number) => { asked.push(from); return v(p.x - 9); };
    expect(keptAt(v(194), v(0), [v(196), v(230)], beside)).toEqual(v(185)); expect(asked).toEqual([8]); expect(keptAt(v(194), v(0), [v(196)], none)).toEqual(v(194));
  });
});
