// A late gang that comes in by a passage too narrow for two: nobody of it may appear right in front of him.
import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Dens } from '../../src/foes/dens';

type Entry = { entry(d: object, foes: readonly { at: Vec }[]): Vec[] | null; beside(): Vec | null };
const at = (x: number, z: number): Vec => ({ x, y: 0, z }), box = { min: at(-10, -10), max: at(10, 10) };
/** a gang with posts at -6 and at 0; he stands at `he`. Every place has a floor and a way, but none has room for a second man */
const comes = (he: Vec, late = 0): Vec[] | null => {
  const nav = { nearest: (p: Vec) => p, lineClear: () => true, path: () => [] }, dens = new Dens({ hero: { pos: he }, time: 100, nav, ready: () => true, seesAt: () => false } as never, []) as unknown as Entry;
  dens.beside = () => null; return dens.entry({ den: { box }, due: 100 - late, tries: 0 }, [{ at: at(-6, 0) }, { at: at(0, 0) }]);
};

test('with nobody at the second post, the second man stands there', () => { expect(comes(at(6, 0))?.[1]).toEqual(at(0, 0)); });
test('if he stands at that post himself, they do not come in this way', () => { for (const x of [0, 1.2, 2.9]) expect(comes(at(x, 0)), `${x} m from it`).toBeNull(); });
test('they are never kept out for good: twelve seconds late they come, a few steps from him', () => { const all = comes(at(0, 0), 12)!; expect(all).toHaveLength(2); for (const p of all) expect(Math.hypot(p.x, p.z)).toBeGreaterThan(3); });
