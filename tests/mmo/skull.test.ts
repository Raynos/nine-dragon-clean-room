import { describe, expect, it } from 'vitest';
import { skull, threat } from '../../src/mmo/hud/target';

describe('the warning over who is far stronger', () => {
  it('shows a skull from five levels above him on, and never over anybody weaker', () => {
    expect([12, 13, 19].map((l) => skull(l, 8))).toEqual([false, true, true]); expect(skull(3, 8)).toBe(false);
  });
  it('stands only where the number is red already', () => {
    for (let his = 1; his <= 20; his++) for (let foe = 1; foe <= 24; foe++) if (skull(foe, his)) expect(threat(foe, his)).toBe('deadly');
  });
});
