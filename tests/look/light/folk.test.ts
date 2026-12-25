// Nobody is a black shape in a street, and no light of the street gets into a talk or a film, whose faces were lit by hand.
import { Vector3, Vector4 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { CityLight, FILMED, folkAt, YIELDS } from '../../../src/look/light/light';

it('gives everybody in a street a floor, a fill and an outline, also where nothing shines', () => { for (const k of folkAt(0)) expect(k).toBeGreaterThan(0); });
it('leaves a talk and a film their own light, and passes softly from one to the other', () => {
  for (const [i, k] of [FILMED.fill, FILMED.floor, FILMED.rim, FILMED.least].entries()) expect(folkAt(1)[i]).toBeCloseTo(k); expect([folkAt(1)[0], ...folkAt(1).slice(2)]).toEqual([0, 0, 0]);
  for (const [i, k] of folkAt(.5).entries()) expect(k).toBeCloseTo((folkAt(0)[i]! + folkAt(1)[i]!) / 2);
});
// (in the middle of a lit market he was pale: 115 of 255 before 87, 25 December 2026)
it('lets fill and floor give way to strong lamps in a street, and keeps the floor in a talk or a film', () => {
  const light = { folk: { value: new Vector4() }, yields: { value: new Vector3(...YIELDS, 0) } }, films = (much: number): number => { CityLight.prototype.filmed.call(light as unknown as CityLight, much); return light.yields.value.z; };
  expect([films(0), films(.5), films(1), films(0)]).toEqual([0, .5, 1, 0]); expect(light.yields.value.toArray()).toEqual([...YIELDS, 0]); expect(YIELDS[1]).toBeGreaterThan(YIELDS[0]);
});
