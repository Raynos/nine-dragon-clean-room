import { expect, it } from 'vitest';
import { Mesh, SkinnedMesh } from 'three/webgpu';
import { BASE_IDS, newGear, slotOf, type BaseId, type Gear } from '../../src/game/items';
import { deliveryCase } from '../../src/hero/delivery-case';
import { dressCourier } from '../../src/hero/equipment';
import { create, type Hero } from '../../src/hero/hero';

function wear(gear: Gear, ...bases: BaseId[]) {
  for (const base of bases) {
    const item = { base, id: gear.next++, grade: 2 as const, level: 2 };
    gear.worn[slotOf(item)] = item;
  }
}
const colours = (hero: Hero) => hero.meshes.map(m => {
  if (!(m instanceof Mesh)) return 0;
  const c = m.geometry.getAttribute('color');
  let sum = 0;
  for (let i = 0; i < c.count; i++) sum += c.getX(i) + 2 * c.getY(i) + 3 * c.getZ(i);
  return sum;
});

it('every item changes the on-body silhouette or dye and can be removed without cumulative recolouring', () => {
  const h = create({}, 1, 'heroPhone'), gear = newGear(), original = colours(h), tri = h.triangles;
  for (const base of BASE_IDS) {
    wear(gear, base);
    dressCourier(h, gear, false, false);
    expect(colours(h), base).not.toEqual(original);
    gear.worn = {};
    dressCourier(h, gear, false, false);
    expect(colours(h), base).toEqual(original);
    expect(h.triangles, base).toBe(tri);
  }
});

for (const tier of ['heroPhone', 'hero'] as const) it(tier + ' shares one fitted mesh through outfit changes and reuses the same parcel during the handoff', () => {
  const h = create({}, 1, tier), gear = newGear(), count = h.meshes.length;
  const box = deliveryCase(h);
  box.carry(false, 0);
  expect(box.parcel.parent).toBe(h.sockets.back);
  wear(gear, 'heat-guard', 'arc-bolt-mod', 'light-boots', 'braided-grip', 'wrist-spring');
  dressCourier(h, gear, true, true);
  expect(deliveryCase(h).parcel).toBe(box.parcel);
  expect(box.parcel.parent).toBe(h.sockets.hook);
  const fit = h.meshes.find(m => m.name === 'fittings') as SkinnedMesh;
  const geo = fit.geometry;
  expect(fit.skeleton).toBe(h.skeleton);
  dressCourier(h, gear, true, true);
  expect(fit.geometry).toBe(geo);
  for (const module of ['wrist-spring', 'sister-lens', 'opera-hat', 'sonar-module', 'insulated-wrap'] as BaseId[]) {
    wear(gear, module);
    dressCourier(h, gear, true, true);
    expect(h.meshes.length).toBe(count + 1);
    expect(h.triangles, module).toBeLessThanOrEqual(tier === 'hero' ? 60000 : 25000);
    for (const name of ['position', 'normal', 'skinWeight']) {
      const attr = fit.geometry.getAttribute(name);
      expect(Array.from(attr.array).every(Number.isFinite), name).toBe(true);
    }
    const weights = fit.geometry.getAttribute('skinWeight');
    let error = 0;
    for (let i = 0; i < weights.count; i++) error = Math.max(error, Math.abs(weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i) - 1));
    expect(error).toBeLessThan(0.00001);
  }
  const full = h.triangles;
  dressCourier(h, gear, true, false);
  expect(h.triangles).toBeLessThan(full);
  expect(fit.geometry).not.toBe(geo);
});
