import { expect, test } from 'vitest';
import { settle, whose } from '../../src/zone/city/district';
import { columns } from '../../src/zone/city/bake';
import { landing, receiving } from '../../src/districts/receiving-floors/gate';
import { area, opens, work } from '../../src/districts/receiving-floors/plan';

test('all seventy rooms, work areas and approaches arrive together on opening the gate and retire on returning to an early save', () => {
  const card = { ...receiving }, cards = [card];
  expect(columns([card.box]).map(c => [c.i, c.k])).toEqual([[5, 5], [5, 6], [6, 5], [6, 6]]);
  for (const open of [false, true, false]) {
    settle(id => open && id === opens, cards);
    expect(!!card.open).toBe(open);
    expect(Object.keys(card.spots)).toHaveLength(open ? 70 : 0);
    expect(card.joins?.length ?? 0).toBe(open ? 1 : 0);
    expect(whose({ x: 120, y: 250, z: 140 }, null, cards)).toBeNull();
    expect(whose(landing, null, cards)?.id).toBe(open ? area : undefined);
    for (const q of work) for (const p of [q.at, q.door, ...(q.back ? [q.back] : [])])
      expect(whose(p, null, cards)?.id, q.id + ' at ' + JSON.stringify(p)).toBe(open ? area : undefined);
  }
});
