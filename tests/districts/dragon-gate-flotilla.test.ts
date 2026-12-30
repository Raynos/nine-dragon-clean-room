import { expect, it } from 'vitest';
import { WishLights } from '../../src/districts/dragon-gate/wish-lights';

it.each([false, true])('holds every flame, hoop, rib and slip of paper in one draw and retires the whole display (phone %s)', phone => {
  const lights = new WishLights(phone);
  const { mesh, points } = lights, g = mesh.geometry;
  expect(g.instanceCount).toBe(72);
  expect(g.index!.count / 3 * 72).toBeLessThan(phone ? 16_000 : 26_000);
  expect(g.groups.length).toBe(0);
  const at = g.getAttribute('iAt'), count = at.count;
  const frozen = at.getY(0);
  lights.release();
  lights.advance(1, undefined, undefined, true);
  expect(at.getY(0)).toBe(frozen);
  expect(points.every(p => p.power === 0)).toBe(true);
  for (let i = 0; i < 230; i++) lights.advance(1 / 60);
  expect(count).toBe(g.instanceCount);
  expect(at.getY(0)).toBeGreaterThan(frozen + 7);
  expect(points).toHaveLength(3);
  expect(points.every(p => p.power > .65 && p.y > 247 && p.y < 255)).toBe(true);
  for (const attr of Object.values(g.attributes)) expect(Array.from(attr.array).every(Number.isFinite)).toBe(true);
  lights.advance(32);
  expect(points.every(p => p.power === 0)).toBe(true);
  expect(at.getY(0)).toBe(frozen);
  let gone = 0;
  for (const q of [g, mesh.material]) q.addEventListener('dispose', () => { gone++; });
  lights.dispose();
  expect(gone).toBe(2);
});
