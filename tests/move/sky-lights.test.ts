import { expect, it } from 'vitest';
import { SkyLights } from '../../src/districts/dragon-gate/sky-lights';

it.each([false, true])('the next burst lights the last bank of smoke as it moves downwind, phone %s', phone => {
  const s = new SkyLights(phone), eye = { x: 2, y: 255, z: 111 };
  const { mesh } = s.smoke, g = mesh.geometry;
  expect(mesh.visible).toBe(false);
  expect(mesh.frustumCulled).toBe(false);
  s.flow.salute('rise');
  s.advance(.4, eye);
  expect(mesh.visible).toBe(true);
  const pos = g.getAttribute('iCloud'), light = g.getAttribute('iGlow');
  const first = s.flow.shells[0];
  const hottest = () => {
    let highest = 0;
    for (let j = 0; j < g.instanceCount; j++) {
      if (Math.abs(pos.getX(j) - first.x) < 6 && Math.abs(pos.getY(j) - first.y) < 6)
        highest = Math.max(highest, light.getX(j));
    }
    return highest;
  };
  s.advance(1.23, eye);
  const before = hottest();
  s.advance(.06, eye);
  expect(hottest()).toBeGreaterThan(before);
  s.advance(2, eye);
  expect(g.instanceCount).toBeGreaterThan(0);
  expect(pos.getX(0)).toBeGreaterThan(first.x);
  expect(pos.getY(0)).toBeGreaterThan(first.y);
  expect(pos.getW(0)).toBeGreaterThan(0);
  expect(g.instanceCount).toBeLessThanOrEqual(pos.count);
  s.advance(4, eye);
  expect(mesh.visible).toBe(false);
  s.flow.salute('return');
  s.advance(.45, eye);
  expect(mesh.visible).toBe(true);
  s.clear();
  expect(mesh.visible).toBe(false);
  s.dispose();
});

it.each([false, true])('draws both volleys within the same buffer, sleeping between visits, phone %s', phone => {
  const lights = new SkyLights(phone), { mesh } = lights;
  const eye = { x: 3, y: 263, z: 114 };
  expect(mesh.visible).toBe(false);
  // A degenerate warm-up quad is not the bounds of the live stream.
  expect(mesh.frustumCulled).toBe(false);
  lights.warm();
  lights.advance(.03, eye);
  expect(mesh.visible).toBe(true);
  for (let i = 0; i < 12; i++) lights.advance(1 / 30, eye);
  expect(mesh.visible).toBe(false);
  lights.flow.salute('rise');
  lights.advance(.1, eye);
  expect(mesh.visible).toBe(true);
  const g = mesh.geometry;
  const p = g.getAttribute('position'), heat = g.getAttribute('aHeat');
  let largest = 0, biggest = 0;
  for (let i = 0; i < 270; i++) {
    if (i === 31) lights.flow.salute('return');
    lights.advance(1 / 30, eye);
    if (!mesh.visible) continue;
    const vertices = g.drawRange.count / 6 * 4;
    expect(vertices).toBeLessThanOrEqual(p.count);
    largest = Math.max(largest, vertices);
    for (let j = 0; j < vertices; j += 17) {
      biggest = Math.max(biggest, heat.getX(j), heat.getY(j), heat.getZ(j));
      if (!(p.getY(j) > 215 && p.getY(j) < 315)) throw Error('Invalid spark height ' + p.getY(j));
    }
  }
  expect(biggest).toBeGreaterThan(4);
  expect(biggest).toBeLessThan(80);
  expect(largest).toBeGreaterThan(3000);
  expect(mesh.visible).toBe(false);
  expect(g.getAttribute('position')).toBe(p);
  lights.flow.salute('rise');
  lights.advance(.1, eye);
  lights.clear();
  expect(mesh.visible).toBe(false);
  lights.dispose();
});
