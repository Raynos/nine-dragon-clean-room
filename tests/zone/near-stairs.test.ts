// What is laid over the plain city's stairs close by him (src/zone/city/painters/surfaces.ts): it comes, goes, and costs nothing where no stair is.
import * as THREE from 'three/webgpu';
import { beforeAll, expect, it } from 'vitest';
import type { Painter, Part, Signed, Site } from '../../src/zone/city/painted';

let signed: Signed;
beforeAll(async () => { (globalThis as { location?: unknown }).location ??= { search: '' }; signed = (await import('../../src/zone/city/painters/surfaces')).default; });
/** a flight of `n` steps that climbs along x from (x, 0, 0) */
const flight = (x: number, n: number, no: number): Part[] => Array.from({ length: n }, (_, i): Part => ({ no: no + i, kind: 'step', cell: 'a' as never, x: x + i * .3, y: i * .18, z: 0, l: .3, h: .18, w: 2, yaw: 0, tint: 0x99907e, surface: 0, boxes: [], dyes: [] }));
const opens = async (): Promise<{ is: Painter; told: { in: number; triangles: number; slowest: number; steps: Record<string, number> }; goes(at: THREE.Vector3, n?: number): void }> => {
  const is = await signed.opens({ scene: new THREE.Scene(), phone: false, plain: new THREE.MeshBasicMaterial(), palette: [0x808080, 0x99907e, 0x4a3020] } as unknown as Site);
  return { is, told: (globalThis as unknown as { nearStairs: never }).nearStairs, goes: (at, n = 200) => { for (let i = 0; i < n; i++) is.draw!(at, 1 / 60); } };
};
const HERE = new THREE.Vector3(1, 2, 3), FAR = new THREE.Vector3(300, 2, 3);

it('lays them when he comes near, and takes them away when he has gone', async () => {
  const { is, told, goes } = await opens(); is.stands('a' as never, flight(0, 12, 0)); goes(FAR); expect(told.triangles).toBe(0); goes(HERE); expect(told.in).toBeGreaterThan(0); expect(told.triangles).toBeGreaterThan(500);
  goes(FAR, 2); expect(told.triangles).toBe(0); expect(told.in).toBe(0); is.end!();
});
it('does nothing where the stairs are the same as before, and takes away at once what is gone', async () => {
  const { is, told, goes } = await opens(), a = flight(0, 12, 0); is.stands('a' as never, a); goes(HERE); const had = told.triangles; for (const k of Object.keys(told.steps)) delete told.steps[k];
  is.stands('a' as never, [...a]); goes(HERE, 20); expect(told.triangles).toBe(had); expect(told.steps).toEqual({});
  is.stands('a' as never, a.slice(0, 6)); goes(HERE, 1); expect(told.triangles).toBe(0); goes(HERE); expect(told.triangles).toBeGreaterThan(0); expect(told.triangles).toBeLessThan(had);
  is.stands('a' as never, []); goes(HERE, 1); expect(told.triangles).toBe(0); is.end!();
});
it('reckons nothing for stairs that are far off, however many the city has', async () => {
  const { is, told, goes } = await opens(); for (let i = 0; i < 200; i++) is.stands(`c${i}` as never, flight(100 + i * 40, 60, i * 100)); goes(HERE, 50); expect(told.steps).toEqual({}); is.end!();
});
it('forgets a cell that is told anew while it is being laid', async () => {
  const { is, told, goes } = await opens(); is.stands('a' as never, flight(0, 40, 0)); goes(HERE, 1); is.stands('a' as never, []); goes(HERE); expect(told.triangles).toBe(0); is.end!();
});
it('lays nothing round the foot of a rail post: most end inside their floor, and a plate there came out through its side', async () => {
  const { laid } = await import('../../src/zone/city/painters/surfaces'), { postEnds } = await import('../../src/look/near/stairs'), { Shape } = await import('../../src/look/parts/shape');
  const up = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), post: Part = { no: 1, kind: 'rail post', cell: 'a' as never, x: 5, y: 1, z: 3, l: 1.1, h: .05, w: .05, yaw: 0, rot: { x: up.x, y: up.y, z: up.z, w: up.w }, tint: 0xa03020, surface: 3, boxes: [], dyes: [] };
  const low = (draw: (s: InstanceType<typeof Shape>) => void): number => { const s = new Shape(); draw(s); const g = s.build(); g.computeBoundingBox(); return g.boundingBox!.min.y; };
  const all = laid([post], false); expect(all).toHaveLength(1); expect(low(all[0]!.draw)).toBeGreaterThan(1.5);
  // (whoever knows that it stands on its floor asks for the plate)
  expect(low((s) => postEnds(s, post, { stands: true }))).toBeCloseTo(-.55, 2);
});
