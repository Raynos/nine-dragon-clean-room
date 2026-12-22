// Which district's name stands over the map: by the boxes on the districts' cards.
import { expect, it } from 'vitest';
import { CARDS, type Card } from '../../src/zone/city/district';
import { districtAt } from '../../src/zone/open/districts';
import { spot } from '../../src/districts/west-market/where';

const card = (id: string, y0: number, y1: number, half = 20): Card => ({ id, number: 1, name: id, box: { min: { x: -half, y: y0, z: -half }, max: { x: half, y: y1, z: half } }, spots: {} });
const low = card('low', 0, 20), high = card('high', 30, 50), yard = card('yard', 0, 10, 5), all = [low, high, yard];

it('two above each other are told apart, and the smaller of two that overlap goes first', () => {
  expect(districtAt({ x: 15, y: 5, z: 0 }, null, all)?.id).toBe('low');
  expect(districtAt({ x: 15, y: 35, z: 0 }, null, all)?.id).toBe('high');
  expect(districtAt({ x: 1, y: 5, z: 1 }, null, all)?.id).toBe('yard');
});
it('a step over the edge keeps the name, a road between two has none', () => {
  expect(districtAt({ x: 22, y: 5, z: 0 }, low, all)?.id).toBe('low');
  expect(districtAt({ x: 22, y: 5, z: 0 }, null, all)).toBeNull();
  expect(districtAt({ x: 30, y: 5, z: 0 }, low, all)).toBeNull();
});
it('every card of the city names its own middle', () => {
  expect(CARDS.length).toBeGreaterThan(1);
  for (const { id, box: { min, max } } of CARDS) expect(districtAt({ x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }, null)?.id).toBe(id);
});
it('leaves the open market its northern road, though the smaller box of a closed district lies across it', () => {
  const cards = CARDS.map(({ open: _, ...c }): Card => (c.id === 'west-market' ? { ...c, open: true } : c)), market = cards.find((c) => c.open)!;
  for (let s = 40; s <= 98; s += 2) for (const q of [-4, 0, 3]) { const [x, y, z] = spot(s, q); expect(districtAt({ x, y, z }, market, cards)?.id, `${s} m north, ${q} m out`).toBe('west-market'); }
});
