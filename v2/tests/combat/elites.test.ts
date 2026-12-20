// What an elite does to somebody who only walks in swinging.
import { expect, it } from 'vitest';
import { CARELESS } from '../../src/combat/bot';
import { fight } from './packs';

it('band 1 bites: a careless level 2 loses to a Red Pole', async () => {
  let careless = 0;
  for (let s = 1; s <= 20; s++) if ((await fight(['red_pole'], 2, 2, s, CARELESS)).won) careless++;
  console.info(`Red Pole at level 2: careless ${careless}/20`);
  expect(careless).toBeLessThanOrEqual(5);
}, 180_000);
