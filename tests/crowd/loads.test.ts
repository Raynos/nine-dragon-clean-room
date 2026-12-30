import { Quaternion, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Baskets } from '../../src/crowd/loads';
import { Things } from '../../src/crowd/things';

it('lets the two loads lag a start, swing through a stop and settle at the same rate on a phone', () => {
  const run = (fps: number) => {
    const load = new Baskets(), q = new Quaternion(), p = new Vector3(), dt = 1 / fps;
    const samples: number[][] = [];
    for (let frame = -3; frame <= 4 * fps; frame++) {
      p.z = Math.max(0, Math.min(1, frame * dt)) * .52;
      const shift = load.offset(p, q, dt);
      if (frame === Math.round(.3 * fps) || frame === Math.round(1.3 * fps) || frame === 4 * fps) samples.push([...shift]);
    }
    return samples;
  };
  const a = run(30), b = run(120);
  expect(a[0][1]).toBeLessThan(-.05);
  expect(a[1][1]).toBeGreaterThan(.05);
  expect(a[1][3]).toBeGreaterThan(.05);
  expect(Math.abs(a[2][3])).toBeLessThan(.009);
  for (let i = 0; i < a.length; i++) for (let k = 0; k < 4; k++) expect(b[i][k]).toBeCloseTo(a[i][k], 5);
});

it('swings the two baskets in opposite directions through a turn and clears a teleport', () => {
  const load = new Baskets(), p = new Vector3(), q = new Quaternion(), dt = 1 / 30;
  for (let i = 0; i < 3; i++) load.offset(p, q, dt);
  for (let i = 0; i < 8; i++) load.offset(p, q.setFromAxisAngle(new Vector3(0, 1, 0), .035 * (i + 1)), dt);
  const held = [...load.offset(p, q, 0)];
  expect(held[0] * held[2]).toBeLessThan(-.002);
  expect(Math.max(...held.map(Math.abs))).toBeLessThanOrEqual(.175);
  expect(load.offset(p, q, 0)).toEqual(held);
  expect(load.offset(p.set(18, 0, 2), q, dt)).toEqual([0, 0, 0, 0]);
});

it('pins the top of each rope to the wood and moves its other end with the fruit', () => {
  const things = new Things(1), mesh = things.meshes.find(m => m.name === 'pole')!;
  const { position: p, aCol: c } = mesh.geometry.attributes;
  let loaded = 0, fixed = 0;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < -.35 && c.getW(i) === -1) loaded++;
    if (p.getY(i) > -.35 && c.getW(i) === 0) fixed++;
  }
  expect(loaded).toBeGreaterThan(fixed);
  expect(loaded + fixed).toBe(p.count);
});
