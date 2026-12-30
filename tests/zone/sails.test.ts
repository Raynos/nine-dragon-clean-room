// Great sails are drawn as one mesh that throws no shadow (dress.ts, shapes.ts). Awnings of the same stuff stay as they were: in tiles, each with its shadow.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { finely } from '../../src/draw/tiles';
import { Dress } from '../../src/zone/city/dress';
import { pack, unpack, type Drawn } from '../../src/zone/city/shapes';

/** a sheet 200 m wide, with more triangles than a tile may have before it is cut finer */
const sheet = () => ({ triangles: 115_200, panes: [], boards: [], bills: [], build: () => new THREE.PlaneGeometry(200, 200, 240, 240).rotateX(-Math.PI / 2) });
const drawn = (look: object): Drawn => ({ look: { shapes: {}, ...look }, lamps: [], solids: [], prints: [], ground: { solids: [] } }) as unknown as Drawn;
const before = finely(sheet().build(), 80, { most: 25_000, fine: 24 }).length;
/** the meshes that the dresser makes of a look, with a stand-in for each stuff */
async function meshes(look: Drawn['look']): Promise<THREE.Mesh[]> {
  const stuff = new Map<string, THREE.Material>(), of = (name: string): THREE.Material => { if (!stuff.has(name)) stuff.set(name, new THREE.MeshBasicMaterial({ name })); return stuff.get(name)!; };
  // Run both paths through the real canvas selection. Only the material
  // factory and GPU upload need stand-ins, as in the other Dress checks.
  const by = Object.assign(Object.create(Dress.prototype) as object, {
    city: { wear: {} }, now: {}, skin: of('skin'),
    sent: { add: () => undefined, shares: () => undefined },
    thins: (name: string) => Promise.resolve(of(name)),
  }) as unknown as { make(...all: unknown[]): Promise<THREE.Group> };
  const g = await by.make({ look }, false, [], [], []);
  return g.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh);
}
for (const [who, way] of [['the page', (d: Drawn) => d], ['a worker', (d: Drawn) => unpack(pack(d))]] as const) test(`drawn by ${who}: sails are one mesh without a shadow, awnings are tiles with theirs`, async () => {
  const sails = await meshes(way(drawn({ sails: sheet() })).look), awnings = await meshes(way(drawn({ awnings: sheet() })).look);
  expect(sails.map((m) => [m.castShadow, (m.material as THREE.Material).name, m.geometry.index!.count / 3])).toEqual([[false, 'awnings', 115_200]]);
  expect(before).toBeGreaterThan(4); expect(awnings.length).toBe(before); expect(awnings.every((m) => m.castShadow)).toBe(true);
  expect(awnings.every(m => (m.material as THREE.Material).name === 'awnings')).toBe(true);
});
