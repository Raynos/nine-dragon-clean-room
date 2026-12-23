// Every hidden climb (src/zone/city/climb.ts): each step can be reached from the one before, none is deadly, and the view and the prize lie on it.
import { expect, it } from 'vitest';
import { faults } from '../../src/zone/city/climb';
import type { Card } from '../../src/zone/city/district';
import type { Finds } from '../../src/zone/finds';
import type { OwnHooks } from '../../src/zone/hooks';

const cards = import.meta.glob<Card>('../../src/districts/*/card.ts', { eager: true, import: 'card' }), hooks = import.meta.glob<OwnHooks>('../../src/districts/*/hooks.ts', { eager: true }), finds = import.meta.glob<Finds>('../../src/districts/*/finds.ts', { eager: true, import: 'finds' });
const all = Object.values(cards).filter((c) => c?.climb).map((c) => ({ id: c.id, climb: c.climb! }));
it('has one at least', () => { expect(all.length).toBeGreaterThan(0); });
it.each(all)('$id: he gets up, and finds what is there', ({ id, climb }) => { expect(faults(climb, { hooks: hooks[`../../src/districts/${id}/hooks.ts`]?.hooks ?? [], finds: finds[`../../src/districts/${id}/finds.ts`] ?? { views: [], hidden: [] } })).toEqual([]); });
it('says what is wrong with one that cannot be done', () => {
  const said = faults({ name: 'no way', sign: { at: [0, 0, 0], turn: 0 }, from: [0, 0, 0], steps: [{ line: 'far' }, { line: 'none' }, { goes: [0, 40, 0] }], view: 'no', prize: 'no' }, { hooks: [{ id: 'far', at: [0, 30, 0], turn: 0, floor: 28 }], finds: { views: [], hidden: [] } });
  expect(said).toHaveLength(7);
});
