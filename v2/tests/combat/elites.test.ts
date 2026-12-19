// One elite, one hero.
import { expect, it } from 'vitest';
import { CARELESS } from '../../src/combat/bot';
import { fight } from './packs';

it('band 1 bites: somebody who only walks in swinging loses to a Red Pole at level 2, and an ordinary player beats him', async () => {
  let careless = 0, ordinary = 0;
  for (let s = 1; s <= 8; s++) {
    if ((await fight(['red_pole'], 2, 2, s, CARELESS)).won) careless++;
    if ((await fight(['red_pole'], 2, 2, s)).won) ordinary++;
  }
  console.info(`Red Pole at level 2: careless ${careless}/8, ordinary ${ordinary}/8`);
  expect(careless).toBeLessThanOrEqual(2);
  expect(ordinary).toBeGreaterThanOrEqual(6);
}, 60_000);
