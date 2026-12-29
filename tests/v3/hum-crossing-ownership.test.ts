import { expect, test } from 'vitest';
import { card } from '../../src/districts/coil-steps/card';
import { scissor, yard } from '../../src/districts/coil-steps/where';
import { CARDS, whose } from '../../src/zone/city/district';
import { districtAt } from '../../src/zone/open/districts';

const all = CARDS.map(c => ({ ...c, open: true as const }));
const others = all.filter(c => c.id !== card.id);

test('the stair keeps one name on every turn, up and down, until the yard', () => {
  expect(districtAt(yard, null, all)?.id).toBe('noodle-yard');
  expect(districtAt(yard, card, all)?.id).toBe('noodle-yard');
  for (const [i, f] of scissor.entries()) {
    const { before, after, low, high, floor, step, n } = f;
    const last = scissor[i - 1]?.after ?? yard;
    const mid = { x: (last.x + before.x) / 2, y: floor, z: (last.z + before.z) / 2 };
    const treads = Array.from({ length: n }, (_, k) => {
      const t = k / (n - 1);
      return { x: low.x + (high.x - low.x) * t, y: floor + step * (k + 1), z: low.z + (high.z - low.z) * t };
    });
    for (const p of [mid, before, ...treads, after]) {
      const id = p.y === yard.y ? 'noodle-yard' : card.id;
      for (const from of [null, card]) expect(districtAt(p, from, all)?.id, JSON.stringify(p)).toBe(id);
    }
  }
});

test('the loading box leaves both the other street and the gaps between flights alone', () => {
  const { min, max } = card.box;
  const mid = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 };
  expect(districtAt(mid, null, all)?.id).toBe('riverside');
  expect(whose(mid, card.id, all)).toBeNull();
  expect(whose(mid, null, all)).toBeNull();
  for (const { low, high, floor, top, east } of scissor) {
    const x = (low.x + high.x) / 2, y = (floor + top) / 2, z = (low.z + high.z) / 2;
    for (const p of [{ x, y, z: z + (east ? -1.395 : 1.395) }, { x, y, z: z + (east ? 1.6 : -1.6) }]) {
      expect(whose(p, card.id, all)?.id, JSON.stringify(p)).toBe(whose(p, null, others)?.id);
    }
  }
});
