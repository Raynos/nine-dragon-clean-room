import { MeshBasicNodeMaterial, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { EVERY, type Box } from '../../src/zone/city/district';
import { RoofNear } from '../../src/zone/city/roof-near';
import { things } from '../../src/zone/city/roof-shapes';
import { kept, KINDS, standing, thing, thingsOf, type RoofRow } from '../../src/zone/city/roofs';

const files = import.meta.glob<readonly RoofRow[]>('../../src/zone/city/roofs/*.json', { eager: true, import: 'default' });
const rows = files['../../src/zone/city/roofs/' + now.city + '.json']!;
const hut: RoofRow = [0, 23.4, 100, 21.7, 321, 656];

// Reproduce both *observed* contacts in the hut's local coordinates.
// A static nav sample was green at each one. Neither was a usable point.
test('the pin and the walk in from Drain touch opposite sides of one added roof', () => {
  const [body] = thing(hut, () => 0);
  const yaw = hut[4] * Math.PI / 180;
  const face = (x: number, z: number) => (x - body.x) * Math.cos(yaw) - (z - body.z) * Math.sin(yaw);
  const wall = body.hx + .35;
  expect(Math.abs(face(21.5, 20.5))).toBeLessThan(wall);
  expect(face(21.40811, 20.42559)).toBeCloseTo(-wall, 3);
  expect(face(25.54910, 22.77979)).toBeCloseTo(wall, 3);
  const arm = (Math.abs(face(21.40811, 20.42559)) - body.hx - .22) /
    (Math.cos(yaw + Math.PI / 4) * Math.cos(8 * Math.PI / 180));
  expect(arm).toBeCloseTo(.132, 3);
});

// Derive the candidate set before neighbourhood filters. It must contain
// just the one original row. The surrounding tank, stairs and tent remain.
function touches([id,x,y,z,,,length]: RoofRow, box: Box): boolean {
  const kind = KINDS[id];
  const r = Math.max(length ? length / 2 : kind.half[0], kind.half[1]) + 1;
  const { min,max } = box;
  return x+r>min.x && x-r<max.x && z+r>min.z && z-r<max.z && y+kind.high>min.y && y<max.y;
}

test.each([false, true])('one hut leaves the lower market in both its near mesh and its solids, phone=%s', async phone => {
  const bounds = kept(EVERY);
  const here = bounds.find(q => q.min.x === 20.85 && q.min.y === 100 && q.min.z === 19.8);
  expect(here).toBeDefined();
  expect(rows.filter(r => touches(r, here!))).toEqual([hut]);
  expect(bounds.filter(q => q !== here && touches(hut, q))).toEqual([]);
  const keptRows = standing(rows, EVERY);
  const present = new Set(keptRows);
  const before = rows.filter(r => present.has(r) || r.join() === hut.join());
  expect(before.length - keptRows.length).toBe(1);
  const nearby = (list: RoofRow[]) => list.filter(r => Math.hypot(r[1]-23, r[2]-100, r[3]-21)<9);
  const solids = (list: RoofRow[]) => thingsOf(nearby(list), undefined);
  expect(solids(before).length - solids(keptRows).length).toBe(thing(hut, () => 0).length);

  async function close(list: RoofRow[]) {
    const seen: string[] = [], skin = new MeshBasicNodeMaterial();
    const art = new RoofNear(skin, nearby(list), { phone, draws: async (group, _, small) => {
      if (small === phone) seen.push(...group.map(r => r.join()));
      return things(group);
    } });
    try {
      for(let i=0; i<30; i++) {
        art.draw(new Vector3(21.5, 101.52, 20.5), .1);
        await Promise.resolve();
      }
      expect(art.stats.triangles).toBeGreaterThan(0);
      return seen.sort();
    } finally { art.end(); skin.dispose(); }
  }
  const was = await close(before);
  expect(was).toContain(hut.join());
  expect(await close(keptRows)).toEqual(was.filter(q => q !== hut.join()));
});
