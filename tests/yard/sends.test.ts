// What a fight throws about costs the graphics card nothing while nothing is thrown, and no more than what is there.
import { expect, it } from 'vitest';
import { DynamicDrawUsage, type InstancedMesh, type Mesh } from 'three/webgpu';
import { M } from '../../src/metrics';
import { Bits } from '../../src/yard/effects';
import { Fire } from '../../src/yard/fire';
import { Flying } from '../../src/yard/flying';
import { yard } from '../foes/yard';

/** every list of a mesh that is one entry for each thing drawn */
const lists = (m: Mesh): { usage: number; version: number }[] => [...Object.values(m.geometry.attributes), (m as InstancedMesh).instanceMatrix].filter((a) => (a as { isInstancedBufferAttribute?: boolean } | undefined)?.isInstancedBufferAttribute) as unknown as { usage: number; version: number }[];

it('sends nothing of sparks, fire and shots while there are none', async () => {
  const r = await yard({ level: 3, seed: 5 }), bits = new Bits(), fire = new Fire(r.fight), fly = new Flying(r.fight), all = [bits.mesh, ...fire.group.children, ...fly.group.children].flatMap((m) => lists(m as Mesh));
  const before = all.map((a) => a.version); expect(all.length).toBeGreaterThan(12);
  for (let i = 0; i < 20; i++) { bits.update(M.tick); fire.update(M.tick); fly.update(M.tick); }
  expect(all.map((a) => a.version)).toEqual(before); expect(all.some((a) => a.usage === DynamicDrawUsage)).toBe(false);
});

it('sends the sparks there are, each time they move, and no more than those', () => {
  const bits = new Bits(), { instanceMatrix: m } = bits.mesh; bits.sparks({ x: 0, y: 1, z: 0 }, 1, 0, 6, 0);
  bits.update(M.tick); const first = m.version; expect(first).toBeGreaterThan(0); expect(m.updateRanges).toEqual([{ start: 0, count: 6 * 16 }]);
  bits.sparks({ x: 0, y: 1, z: 0 }, 1, 0, 4, 0); bits.update(M.tick); expect(m.version).toBeGreaterThan(first); expect(m.updateRanges).toEqual([{ start: 0, count: 10 * 16 }]);
  for (let i = 0; i < 60; i++) bits.update(M.tick); expect(bits.mesh.count).toBe(0); const over = m.version; bits.update(M.tick); expect(m.version).toBe(over);
});
