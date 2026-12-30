import { expect, test } from 'vitest';
import { PLAN } from '../../src/districts/dragon-gate/plan';
import { Shape } from '../../src/look/parts/shape';
import { drawStretch, stretches } from '../../src/look/street/edges';
import { railLight } from '../../src/look/street/rail-light';
import { Rough } from '../../src/look/things/make';

// In the first turn over the well the portrait camera passes within a
// metre of the wire. The next shade crosses the rider's silhouette.
function westernEdge(out = false) {
  const s = new Shape(); s.dead = out;
  const west = PLAN.fronts.find(f => f.id === 'well w')!;
  for (const q of stretches(PLAN, west)) drawStretch(s, PLAN, q);
  const g = s.build(), { position: p, aSurf } = g.attributes;
  const light: number[] = [];
  let hanging = false;
  for (let i = 0; i < p.count; i++) {
    const radius = Math.hypot(p.getX(i) + 8.96, p.getZ(i) - 119.929);
    const height = p.getY(i);
    if (radius < .12 && height > 253.27 && height < 253.57 && aSurf.getZ(i)) light.push(aSurf.getZ(i));
    if (radius < .01 && height > 253.56 && height < 253.58) hanging = true;
  }
  return { light, hanging, p: p.array };
}

test('the shade hangs from the rail wire and the two hoops interrupt the lit paper', () => {
  const { light, hanging } = westernEdge();
  expect(hanging).toBe(true);
  expect(Math.max(...light)).toBeLessThan(.3);
  expect(Math.max(...light) - Math.min(...light)).toBeGreaterThan(.16);
});

test('an outage keeps every fitting in place and cuts the light through the paper', () => {
  const dark = westernEdge(true);
  expect(dark.light).toEqual([]);
  expect(dark.p).toEqual(westernEdge().p);
});

test('the hanging light and its support stay within the previous tube cost in both street meshes', () => {
  for (const shape of [new Shape(), new Rough(.045)]) {
    railLight(shape, [0, 0, 0], [1, .24, .07]);
    expect(shape.triangles).toBeGreaterThan(0);
    expect(shape.triangles).toBeLessThanOrEqual(shape instanceof Rough ? 36 : 108);
  }
});
