import { expect, test } from 'vitest';
import { CARDS, whose, type Card, type Interior } from '../../src/zone/city/district';
import { doors, road } from '../../src/zone/city/road';

const inside = ({ centre: [x, y, z] }: Interior) => ({ x, y: y + .12, z });

test('two apartments loaded together cannot connect two unrelated streets', () => {
  const box = (min: number, max: number) => ({ min: { x: min, y: 0, z: 0 }, max: { x: max, y: 4, z: 4 } });
  const exit = (x: number) => ({ x, y: 0, z: 2 });
  const rooms: Interior[] = [6, 26].map(x => ({ centre: [x, 0, 2], half: 1, deep: 1, high: 2.6, sin: -1, cos: 0 }));
  const cards = [
    { id: 'near', open: true, box: box(0, 5) }, { id: 'far', open: true, box: box(20, 25) },
    { id: 'block', open: true, box: box(0, 30), interiors: rooms,
      joins: [{ to: 'near', at: exit(4) }, { to: 'far', at: exit(24) }] },
  ] as unknown as Card[];
  const gates = doors(cards, () => true);
  expect(road(exit(1), exit(22), cards, gates)).toBeNull();
  expect(road(exit(6), exit(26), cards, gates)).toBeNull();
  expect(road(exit(6), exit(22), cards, gates)).toBeNull();
  expect(road(exit(1), exit(26), cards, gates)).toBeNull();
  expect(road(exit(6), exit(1), cards, gates)?.map(d => d.to)).toEqual(['near']);
  expect(road(exit(22), exit(26), cards, gates)?.map(d => d.to)).toEqual(['block']);
});

test('every shop gets its own return address even when a closer door belongs to its neighbour', () => {
  const gates = doors(CARDS, () => true);
  let n = 0;
  for (const card of CARDS) for (const [i, room] of (card.interiors ?? []).entries()) {
    const [p, q] = [inside(room), card.joins![i]!.at];
    const id = card.id + ' #' + i;
    expect(whose(p, null)?.id, id).toBe(card.id);
    expect(road(p, p, CARDS, gates), id).toEqual([]);
    expect(road(p, q, CARDS, gates)?.[0]?.at, id).toEqual(q);
    expect(road(q, p, CARDS, gates)?.at(-1)?.at, id).toEqual(q);
    n++;
  }
  expect(n).toBeGreaterThanOrEqual(138);
});
