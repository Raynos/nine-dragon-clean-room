import { expect, it } from 'vitest';
import { ties } from '../../src/districts/hanging-village/way';
import { Shape } from '../../src/look/parts/shape';

it('houses sharing a rope make one binding in each row', () => {
  const s = new Shape(), seen = new Set<string>();
  ties(s);
  s.each((a,b,c) => {
    seen.add([a,b,c].map(v => v.map(x => Math.round(10000*x)).join(',')).sort().join('/'));
  });
  expect(seen.size).toEqual(s.triangles);
});
