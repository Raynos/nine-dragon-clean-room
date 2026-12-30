import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { mandarin } from '../../src/crowd/produce';

it('turns the peel through the light without a seam, a black pole or an inverted leaf', () => {
  const [peel, , tip] = mandarin(), p = peel.attributes.position, n = peel.attributes.normal;
  const same = new Map<string, Vector3>();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 1e6)).join();
    const normal = new Vector3().fromBufferAttribute(n, i);
    expect(normal.length()).toBeCloseTo(1, 5);
    const old = same.get(key);
    if (old) expect(old.angleTo(normal)).toBeLessThan(.01);
    same.set(key, normal);
  }
  expect(same.size).toBeLessThan(p.count - 20);
  const leaf = tip.attributes.normal;
  for (let i = 0; i < leaf.count; i++) expect(leaf.getY(i)).toBeGreaterThan(.65);
});

it('shelters the side against the thumb and the belly against the palm', () => {
  const [g] = mandarin(), p = g.attributes.position, c = g.attributes.color;
  const warm = (x: number, y: number, z: number) => {
    let index = -1, nearest = Infinity;
    for (let i = 0; i < p.count; i++) {
      const d = Math.hypot(p.getX(i) - x, p.getY(i) - y, p.getZ(i) - z);
      if (d < nearest) { index = i; nearest = d; }
    }
    expect(nearest).toBeLessThan(.009);
    return c.getX(index);
  };
  expect(warm(-.04, -.003, -.004)).toBeLessThan(warm(.04, 0, 0) * .8);
  expect(warm(.005, -.031, -.017)).toBeLessThan(warm(0, .032, -.018) * .56);
});
