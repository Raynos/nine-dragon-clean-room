// Nobody is a black shape in a street, and no light of the street gets into a talk or a film, whose faces were lit by hand.
import { expect, it } from 'vitest';
import { FILMED, folkAt } from '../../../src/look/light/light';

it('gives everybody in a street a floor, a fill and an outline, also where nothing shines', () => { for (const k of folkAt(0)) expect(k).toBeGreaterThan(0); });
it('leaves a talk and a film their own light, and passes softly from one to the other', () => {
  for (const [i, k] of [FILMED.fill, FILMED.floor, FILMED.rim, FILMED.least].entries()) expect(folkAt(1)[i]).toBeCloseTo(k); expect([folkAt(1)[0], ...folkAt(1).slice(2)]).toEqual([0, 0, 0]);
  for (const [i, k] of folkAt(.5).entries()) expect(k).toBeCloseTo((folkAt(0)[i]! + folkAt(1)[i]!) / 2);
});
