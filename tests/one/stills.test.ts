import { expect, it } from 'vitest';
import type * as THREE from 'three/webgpu';
import { BACK, FIRST, stillPeople, type Still } from '../../src/one/stills';

it('leans them on the sill, keeps them out of the wall, and stands the others on their feet', async () => {
  const at = [5, 20, 3] as const, places: Still[] = [{ kind: 'aunt', does: 'sill', at, facing: 0, seed: 1 }, { kind: 'uncle', does: 'cup', at, facing: 0, seed: 2 }, { kind: 'uncle', does: 'rail', at, facing: Math.PI / 2, seed: 3 }];
  const people = await stillPeople(places); expect(people.group.children).toHaveLength(2);
  const [aunt, uncle] = people.group.children.map((m) => (m as THREE.Mesh).geometry);
  for (const g of [aunt, uncle]) for (const v of g.attributes.position.array) if (!Number.isFinite(v)) throw new Error('a point is nowhere');
  aunt.computeBoundingBox(); uncle.computeBoundingBox();
  const a = aunt.boundingBox!, u = uncle.boundingBox!;
  expect(a.min.z).toBeGreaterThanOrEqual(at[2] - BACK - 1e-6); expect(a.max.y - at[1]).toBeGreaterThan(0.35); expect(a.max.y - at[1]).toBeLessThan(0.85);
  // the hands: what is ahead of the wall's face and nearest to the sill neither sinks into it nor hangs over it
  let low = Infinity; const p = aunt.attributes.position, m = aunt.attributes.mat; for (let i = 0; i < p.count; i++) if (m.getX(i) === 5 && p.getZ(i) > at[2] + 0.03 && p.getY(i) < at[1] + 0.25) low = Math.min(low, p.getY(i) - at[1]);
  console.log('hands over the sill', low.toFixed(3), 'reach', (a.max.z - at[2]).toFixed(2), 'head', (a.max.y - at[1]).toFixed(2), 'triangles', people.triangles);
  expect(low).toBeGreaterThan(-0.04); expect(low).toBeLessThan(0.06);
  expect(Math.abs(u.min.y - at[1])).toBeLessThan(0.06); expect(u.max.y - at[1]).toBeGreaterThan(1.4); expect(u.max.y - at[1]).toBeLessThan(1.95);
  // drawn from the first picture on wherever he looks, or their shaders are only made when he looks up; later only when he sees them
  const mesh = people.group.children[0] as THREE.Mesh, draw = mesh.onBeforeRender as unknown as () => void;
  expect(mesh.frustumCulled).toBe(false); for (let i = 0; i < FIRST; i++) draw(); expect(mesh.frustumCulled).toBe(true);
  people.stop();
}, 120_000);
