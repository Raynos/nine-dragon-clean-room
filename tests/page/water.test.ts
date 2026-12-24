import { expect, it } from 'vitest';
import { sheetsOf, watersOf, type CityWater } from '../../src/page/water';

const river: CityWater = { c: [-56, 62.4, -62], half: [20, 0.3, 7], yaw: -108.43, top: 62.7, area: 627, depth: 2.58 };

it('takes the waters he swims in, and leaves out what he wades through, what lies covered and what has no numbers', () => {
  const got = watersOf([river, { ...river, depth: 0.5 }, { ...river, area: 0 }, { ...river, depth: NaN }]);
  expect(got.map((w) => w.id)).toEqual(['water0']); expect(got[0].floor).toBeCloseTo(60.12); expect(got[0].top).toBe(62.7);
});
it('draws every open one, shallow ones too, turned as the file says and facing up', () => {
  const { pos, idx } = sheetsOf([river, { ...river, depth: 0.1 }, { ...river, area: 0 }]); expect(pos.length).toBe(24); expect(idx.length).toBe(12);
  // its long side runs along the yaw: x with the cosine, z against the sine
  const p = (i: number): [number, number] => [pos[i * 3], pos[i * 3 + 2]], [a, , , d] = [0, 1, 2, 3].map(p), yaw = (river.yaw * Math.PI) / 180;
  expect((d[0] - a[0]) / 40).toBeCloseTo(Math.cos(yaw), 4); expect((d[1] - a[1]) / 40).toBeCloseTo(-Math.sin(yaw), 4);
  const [u, v] = [idx[1], idx[2]].map((k) => p(k).map((c, i) => c - p(idx[0])[i])); expect(u[1] * v[0] - u[0] * v[1]).toBeGreaterThan(0);
});
it('ends a sheet at the side of the city\'s cube, and draws nothing of one that lies outside', () => {
  const { pos, idx } = sheetsOf([{ ...river, c: [-245, 62.4, -62] }, { ...river, c: [-280, 62.4, -62] }]); expect(idx.length).toBeGreaterThanOrEqual(3); expect(Math.min(...pos.filter((_, i) => i % 3 === 0))).toBe(-250);
  expect(Math.max(...idx)).toBeLessThan(pos.length / 3); expect(Math.max(...pos.filter((_, i) => i % 3 === 0))).toBeGreaterThan(-240);
});
