import type * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { card } from '../../src/districts/kitchen-line/card';
import bodies from '../../src/districts/kitchen-line/bodies.json';
import { load } from '../../src/districts/kitchen-line/look';
import { PLAN } from '../../src/districts/kitchen-line/plan';
import { faults } from '../../src/look/street/plan';
import { Physics } from '../../src/core/physics';
import { zone } from '../../src/districts/kitchen-line/zone';
import { eliteOf } from '../../src/zone/grounds';
import { GridNav } from '../../src/foes/nav';
import { Passing } from '../../src/districts/kitchen-line/train';

describe('Kitchen Line', () => {
  it('has a street that can be dressed, and light enough for a phone', async () => {
    expect(faults(PLAN)).toEqual([]);
    const look = (await load({ phone: true })).look!, all = [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet].reduce((n, s) => n + (s?.triangles ?? 0), 0);
    expect(all).toBeGreaterThan(200_000); expect(all).toBeLessThan(700_000);
  });
  it('draws again what it hides: the arcade and the pier are in its own file', () => { expect(bodies.rows.length).toBeGreaterThan(200); for (const [, x, y, z] of bodies.rows) expect(card.covers!.some((b) => x! > b.min.x && x! < b.max.x && y! > b.min.y && y! < b.max.y && z! > b.min.z && z! < b.max.z)).toBe(true); });
  it('has every spot inside or beside it', () => { for (const [name, m] of Object.entries(card.spots)) { expect(m.at.x, name).toBeGreaterThan(card.box.min.x - 5); expect(m.at.z, name).toBeLessThan(card.box.max.z + 15); } });
  it('carries him wherever it is paved: the city\'s own slabs end on a slant before the noodle row', async () => {
    const ph = await Physics.create(), { ground } = await load({ phone: true }); ph.addStatic(ground!.solids!); ph.world.step();
    for (const [x, z] of [[-174, 11.5], [-175, 13], [-176.5, 16.5], [-150, -60]] as const) { const hit = ph.cast(x, 251, z, 0, -1, 0, 3); expect(hit, `${x}, ${z}`).not.toBeNull(); }
  });
  it('has three gangs and a patrol, each man on the paving, apart from the next and in his own camp, also at the far end of his walk', async () => {
    const ph = await Physics.create(), { ground } = await load({ phone: true }); ph.addStatic(ground!.solids!); ph.world.step(); expect(zone.camps.map((c) => !!c.walks)).toEqual([false, false, false, true]);
    for (const c of zone.camps) for (const band of c.bands) { expect(band.some(eliteOf), c.name).toBe(!!c.hard); for (const m of band) for (const by of [{ x: 0, z: 0 }, c.walks?.by ?? { x: 0, z: 0 }]) {
      expect(m.own, c.name).toBeTruthy(); const x = m.at.x + by.x, z = m.at.z + by.z, { min, max } = c.box, hit = ph.cast(x, 252, z, 0, -1, 0, 4); expect(hit, `${c.name} ${x}, ${z}`).not.toBeNull(); expect(ph.cast(x, 250.6, z, 1, 0, 0, 0.3), `${c.name} ${x}, ${z} stands in something`).toBeNull();
      expect(x > min.x && x < max.x && z > min.z && z < max.z, `${c.name} ${x}, ${z}`).toBe(true); for (const o of band) if (o !== m) expect(Math.hypot(o.at.x - m.at.x, o.at.z - m.at.z)).toBeGreaterThan(1.1);
    } }
    // (east of the cliff the city has no ways: whoever stands out there needs a camp with its own, or he is gone at once)
    for (const c of zone.camps) if (c.mark.x > -165 && Math.abs(c.mark.z) < 6) { const nav = new GridNav(ph, c.roof!); for (const m of c.bands.flat()) expect(nav.nearest(m.at, 0.9), c.name).not.toBeNull(); }
    for (const j of zone.jobs.filter((q) => !q.work)) expect(zone.camps.some((c) => j.counts({ den: c.id, rank: c.hard ? 'elite' : 'common' } as never)), j.name).toBe(true);
  });
  it('sends the train out at once when it is wanted, and leaves one alone that is on its way', () => {
    const t = new Passing(), first = (): number => (t.group.children[0] as THREE.InstancedMesh).instanceMatrix.array[12]!; t.put(-10); expect(t.group.visible).toBe(false);
    t.comes(); t.step(1); expect(t.group.visible).toBe(true); t.step(5); const at = first(); t.comes(); expect(first()).toBe(at); t.end();
  });
});
