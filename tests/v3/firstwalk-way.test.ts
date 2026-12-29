import { expect, test } from 'vitest';
import { openingStops } from '../../src/districts/dragon-gate/opening';
import { marketNets } from '../../src/districts/dragon-gate/market-net';
import { Catches } from '../../src/move/catches';
import { wayUp } from '../../src/one/m1/return-way';
import { box, Hands, yard } from '../move/hands';

test('a fall onto the canvas or a visit to the market floor leads to the square by walking to each marker', async () => {
  const place = await yard([box(1, 225.5, 114, 32, .5, 32), box(1, 249.5, 99, 32, .5, 5), ...openingStops()]);
  const catches = new Catches(place.phys, { softs: marketNets() });
  for (const [x, y, z] of [[-3, 251.45, 114.25], [8.8, 251.45, 109], [5, 226.05, 108.6], [8.8, 226.05, 107]] as const) {
    const hand = new Hands(place, { x, y, z }, catches);
    hand.run(2.5);
    const p = hand.hero.pos;
    const reached = hand.run(55, () => {
      const goal = wayUp(p);
      if (!goal) return true;
      const { at } = goal;
      const d = Math.hypot(at.x - p.x, at.z - p.z);
      if (d < .05) return true;
      hand.stick((at.x - p.x) / d, (at.z - p.z) / d);
      return false;
    });
    expect([reached, p.y >= 249.95, p.z <= 104, hand.hero.vital.hp], JSON.stringify({ x, y, z, p, goal: wayUp(p) })).toEqual([true, true, true, 100]);
    hand.remove();
  }
});

test('each turn under the red gate names the open flight instead of the floor overhead', () => {
  const at = (x: number, y: number, z: number) => wayUp({ x, y, z })?.at;
  expect(at(-10.3, 250, 120)).toBeUndefined();
  expect(at(-8.9, 249, 74.7)).toBeUndefined();
  expect(at(-4, 226, 89)).toMatchObject({ x: 11.75, z: 89 });
  expect(at(-102, 226, 89)).toBeUndefined();
  for (let n = 0; n < 8; n++) {
    const h = 226 + n * 3, east = n % 2 === 0;
    const z = east ? 87.43 : 90.57;
    expect(at(15, h + (east ? 1 : 2), z)).toMatchObject({ y: h + 3.05, z });
    if (n < 7) expect(at(east ? 18.9 : 12.6, h + 3, z)).toMatchObject({ y: h + 3.05, z: east ? 90.57 : 87.43 });
  }
});

test('gallery exits stay on the current floor, and walking under the iron stair sends you back to its foot', () => {
  for (const [x, z] of [[-8.1, 116.4], [10.1, 110.9], [4, 123.1], [-3, 104.9]] as const) {
    expect(wayUp({ x, y: 237.1, z })?.at).toEqual({ x: -6.75, y: 237.15, z: 121.45 });
    expect(wayUp({ x, y: 242.1, z })?.at).toEqual({ x: -6.75, y: 242.15, z: 106.25 });
  }
  expect(wayUp({ x: 8.8, y: 226, z: 119 })?.at).toMatchObject({ x: 8.8, y: 226.05, z: 108.65 });
});
