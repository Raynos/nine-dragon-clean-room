import { expect, it } from 'vitest';
import type { Nav } from '../../src/foes/nav';
import { Ways } from '../../src/game/way';
import { standOn } from '../../src/game/where';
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
