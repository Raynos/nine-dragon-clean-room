import { expect, test } from 'vitest';
import { flag, linen } from '../../src/things/small';

test('a distant piece of washing still has dye inside its pale hem', () => {
  const g = flag(.44, .76, 0, 2).cloth!.build(), cloth = g.getAttribute('aCloth');
  const edge = Array.from({ length: cloth.count }, (_, i) => cloth.getZ(i));
  expect(Math.max(...edge)).toBeLessThan(.25);
});

test.each([0, 1, 2] as const)('ward linen hangs from its pegs and has depth across the folds, level %s', level => {
  const g = linen(1.5, 2.1, 2, level).cloth!.build();
  const p = g.getAttribute('position'), dye = g.getAttribute('aCloth'), n = g.getAttribute('normal');
  let low = Infinity, high = -Infinity, fixed = 0, loose = 0;
  for (let i = 0; i < p.count; ++i) {
    low = Math.min(low, p.getZ(i)); high = Math.max(high, p.getZ(i));
    expect(Number.isFinite(n.getX(i) + n.getY(i) + n.getZ(i))).toBe(true);
    if (p.getY(i) > 1.047) {
      expect(dye.getW(i)).toBe(0); fixed++;
    }
    if (p.getY(i) < -.66) {
      expect(dye.getW(i)).toBeGreaterThan(.55); loose++;
    }
    expect(dye.getZ(i)).toBe(0);
    expect(dye.getX(i)).toBeLessThan(.91);
  }
  expect(high - low).toBeGreaterThan(.067);
  expect(fixed).toBeGreaterThanOrEqual(2);
  expect(loose).toBeGreaterThanOrEqual(3);
  if (level === 2) expect(g.index!.count).toBeLessThanOrEqual(90);
});
