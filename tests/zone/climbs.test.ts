// Every hidden climb (src/zone/city/climb.ts): each step can be reached from the one before, none is deadly, and the view and the prize lie on it.
import { expect, it } from 'vitest';
import { faults } from '../../src/zone/city/climb';
import type { Card } from '../../src/zone/city/district';
import type { Finds } from '../../src/zone/finds';
import type { Hook, OwnHooks } from '../../src/zone/hooks';
import irons from '../../src/zone/city/hooks/878defec.json';

const cards = import.meta.glob<Card>('../../src/districts/*/card.ts', { eager: true, import: 'card' }), hooks = import.meta.glob<OwnHooks>('../../src/districts/*/hooks.ts', { eager: true }), finds = import.meta.glob<{ finds?: Finds; findsNow?: (down: boolean) => Finds }>('../../src/districts/*/finds.ts', { eager: true }), zones = import.meta.glob<{ zone?: { finds?: Finds } }>('../../src/districts/*/zone.ts', { eager: true });
/** the city's own irons, by the names they have in the game */
const CITY: readonly Hook[] = (irons as [number, number, number, number, number, number][]).map(([x, y, z, turn, floor, into], i) => ({ id: `city/${i}`, at: [x, y, z], turn, floor, in: into }));
/** a district's finds: its own file has them, or its zone.ts */
const findsOf = (id: string): Finds => { const own = finds[`../../src/districts/${id}/finds.ts`]; return own?.finds ?? own?.findsNow?.(false) ?? zones[`../../src/districts/${id}/zone.ts`]?.zone?.finds ?? { views: [], hidden: [] }; };
const all = Object.values(cards).filter((c) => c?.climb).map((c) => ({ id: c.id, climb: c.climb! }));
it('has one at least', () => { expect(all.length).toBeGreaterThan(0); });
it.each(all)('$id: he gets up, and finds what is there', ({ id, climb }) => { expect(faults(climb, { hooks: [...(hooks[`../../src/districts/${id}/hooks.ts`]?.hooks ?? []), ...CITY], finds: findsOf(id) })).toEqual([]); });
it('says what is wrong with one that cannot be done', () => {
  const said = faults({ name: 'no way', sign: { at: [0, 0, 0], turn: 0 }, from: [0, 0, 0], steps: [{ line: 'far' }, { line: 'none' }, { goes: [0, 40, 0] }], view: 'no', prize: 'no' }, { hooks: [{ id: 'far', at: [0, 30, 0], turn: 0, floor: 28 }], finds: { views: [], hidden: [] } });
  expect(said).toHaveLength(7);
});
