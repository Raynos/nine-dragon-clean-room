import { expect, test } from 'vitest';
import { card } from '../../src/districts/dragon-gate/card';
import { stops } from '../../src/districts/dragon-gate/square';
import { solidsOf } from '../../src/page/pieces';
import type { Packed } from '../../src/page/city-file';
import { undress } from '../../src/zone/city/undress';
import { box, Hands, yard } from '../move/hands';

// Actual uncut city pieces 3394 and 3398. The red centre post used to stand exactly where
// the open doors invited a visitor, with a full block of solid stone behind the threshold.
const original = [
  { id: '3394', c: [1, 252.6, 131.8], size: [.6, 5.2, .6], kind: '', shape: 'box', yaw: 0 },
  { id: '3398', c: [1, 252.6, 137], size: [15, 5.2, 8], kind: 'shell', shape: 'box', yaw: 0 },
];
const hall = async () => {
  const file = { city: { pieces: original, land: {}, counts: { pieces: 2 } }, drawn: { rows: [], bars: [], counts: { rows: 0, bars: 0 } } } as unknown as Packed;
  undress(file, [card]);
  return yard([box(1, 249.5, 137, 31, .5, 12), ...file.city.pieces.flatMap(solidsOf), ...stops()]);
};

test('walk under the front eaves, over the sill and back out on foot on either shoulder', async () => {
  const place = await hall();
  for (const x of [.34, 1, 1.66]) {
    const h = new Hands(place, { x, y: 250.06, z: 130.27 });
    h.stick(0, 1);
    expect(h.run(3, () => h.hero.pos.z > 137), JSON.stringify(h.hero.pos)).toBe(true);
    h.stick(0, -1);
    expect(h.run(3, () => h.hero.pos.z < 130.65), JSON.stringify(h.hero.pos)).toBe(true);
    expect(h.hero.grounded).toBe(true);
    h.remove();
  }
});

test('the temple still holds its side walls, high roof and barred rear door', async () => {
  const place = await hall();
  for (const [x, z] of [[-1, 0], [1, 0], [0, 1]] as const) {
    const h = new Hands(place, { x: 1, y: 250.13, z: 137 });
    h.stick(x, z); h.run(2);
    const p = h.hero.pos;
    expect([p.x > -6.5, p.x < 8.5, p.z < 141, h.hero.grounded]).toEqual([true, true, true, true]);
    h.remove();
  }
  const roof = new Hands(place, { x: 1, y: 255.4, z: 137 });
  roof.run(.6);
  expect(roof.hero.pos.y).toBeCloseTo(255.2, 1);
  roof.remove();
});
