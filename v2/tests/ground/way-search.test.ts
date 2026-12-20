import { expect, it } from 'vitest';
import type { Nav } from '../../src/foes/nav';
import { Ways } from '../../src/game/way';
import { standOn } from '../../src/game/where';
import { FlatNav } from '../../src/ground/flat-nav';
import { StackCity } from '../../src/ground/stack';

it('keeps the first hidden corner without searching twice from the same position', () => {
  standOn(new StackCity());
  const ways = new Ways(), from = { x: 0, y: 250, z: 0 };
  const corner = { x: 2, y: 250, z: 0 }, goal = { x: 4, y: 250, z: 0 };
  let searches = 0;
  const nav: Nav = {
    nearest: (p) => p,
    lineClear: (a, b) => a === b,
    path: () => { searches++; return [corner, goal]; },
  };

  expect(ways.to(from, goal, nav)).toEqual({ at: corner, left: 4, stairs: false });
  expect(searches).toBe(1);
  expect(ways.to({ ...from, x: 1 }, goal, nav)).toEqual({ at: corner, left: 3, stairs: false });
  expect(searches).toBe(2);
});

it('reuses a guidance suffix with its directed drop and clears it for another destination', () => {
  const start = { x: 0, y: 4, z: 0 }, ledge = { ...start, x: 1 };
  const landing = { x: 2, y: 0, z: 0 }, goal = { ...landing, x: 3 };
  const nav = new FlatNav({
    min: { x: 0, y: 0, z: 0 }, nx: 7, nz: 1,
    first: Uint32Array.of(0, 1, 2, 3, 3, 4, 5, 6),
    y: Float32Array.of(4, 4, 4, 0, 0, 0), drops: Uint32Array.of(2, 3),
  });
  const first = nav.path(start, goal, Infinity)!;
  expect(first.filter(p => p.drop)).toEqual([{ ...landing, drop: true }]);
  expect(first.at(-1)).toEqual(goal);
  expect(nav.path(landing, goal, 1)).toBeNull();
  expect(nav.path(ledge, goal, Infinity)).toEqual([ledge, { ...landing, drop: true }, goal]);
  expect(nav.path(start, ledge, Infinity)).toEqual([ledge]);
  expect(nav.path(landing, ledge, Infinity)).toBeNull();
  expect(nav.path(start, goal, Infinity)).toEqual(first);
});
