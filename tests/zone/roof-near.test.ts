// The things on roofs as he sees them from near by (src/zone/city/roof-near.ts, roof-shapes.ts): each kind has a look, and they come and go with him.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';

vi.mock('../../src/zone/city/files', () => ({ roofsFile: () => null })); vi.mock('../../src/zone/city/shapes', () => ({ roofsDrawn: () => Promise.reject(new Error('no worker')) }));
const { RoofNear } = await import('../../src/zone/city/roof-near'), { clothes, SHAPED, things } = await import('../../src/zone/city/roof-shapes'), { KINDS } = await import('../../src/zone/city/roofs');
type Row = import('../../src/zone/city/roofs').RoofRow;
it('every kind has a look for near by, of no more than 9,000 triangles', () => {
  expect([...SHAPED].sort()).toEqual(KINDS.map((k) => k.name).sort());
  KINDS.forEach((k, i) => { const n = things([[i, 0, 0, 0, 30, 12, ...(k.long ? [4] : [])] as unknown as Row]).index!.count / 3; expect(n, k.name).toBeGreaterThan(100); expect(n, k.name).toBeLessThan(9000); });
  expect(clothes([[KINDS.findIndex((k) => k.name === 'washing'), 0, 0, 0, 0, 5]]).index!.count).toBeGreaterThan(100);
});
it('they come in near him, go when he goes, and nothing is made for whoever flies past', async () => {
  const rows: Row[] = [[2, 0, 0, 0, 0, 1], [2, 200, 0, 0, 0, 2]], asked: number[] = [], near = new RoofNear(new THREE.MeshBasicNodeMaterial(), rows, { phone: false, draws: async (r) => { asked.push(r[0]![1]); return things(r); } });
  const stays = async (x: number): Promise<number> => { for (let i = 0; i < 40; i++) { near.draw(new THREE.Vector3(x, 2, 0), .1); await Promise.resolve(); await Promise.resolve(); } return near.stats.pieces; };
  expect(await stays(5)).toBe(1); expect(asked).toEqual([0]); expect(await stays(100)).toBe(0); expect(near.stats.triangles).toBe(0); expect(await stays(195)).toBe(1); await stays(100); asked.length = 0;
  for (let x = 100; x > -100; x -= 6) { near.draw(new THREE.Vector3(x, 2, 0), .1); await Promise.resolve(); } expect(asked).toEqual([]); near.end();
});
