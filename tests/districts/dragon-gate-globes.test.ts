import { expect, it } from 'vitest';
import { HangingLights } from '../../src/districts/dragon-gate/hanging-lights';

it.each([false, true])('draws every rib, thread and weight in one moving batch at phone=%s', phone => {
  const lights = new HangingLights(phone);
  const { geometry: g } = lights.mesh;
  expect(g.instanceCount).toBe(27);
  expect(lights.lit.length).toBe(13);
  expect(g.index!.count / 3 * g.instanceCount).toBeLessThan(phone ? 12600 : 22000);
  const data = g.getAttribute('iCore');
  const before = data.getY(5);
  const p = lights.flow.all[5]!;
  const origin = { x: p.body.x, y: p.body.y, z: p.body.z };
  lights.draw(1 / 20, origin, false, { pos: { ...origin, y: origin.y - 1 }, vel: { x: 1, y: 9, z: 1 }, open: 1 });
  expect(data.getY(5)).not.toBe(before);
  expect(data.getY(5) + lights.mesh.position.y).toBeCloseTo(p.body.y, 5);
  const t = lights.flow.time;
  lights.draw(.1, { x: 230, y: 300, z: 60 }, false);
  expect(lights.flow.time).toBe(t);
  lights.draw(.1, origin, true);
  expect(lights.flow.time).toBe(t);
  expect(g.boundingSphere!.radius).toBeLessThan(18);
  for (const name of Object.keys(g.attributes)) {
    expect(g.getAttribute(name).array.every(Number.isFinite), name).toBe(true);
  }
  lights.dispose();
});
