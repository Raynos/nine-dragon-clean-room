import { expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three/webgpu';
import { CHALLENGES } from '../../src/chapter/challenges';
import { newGear, slotOf, type BaseId } from '../../src/game/items';
import { deliveryCase } from '../../src/hero/delivery-case';
import { dressCourier } from '../../src/hero/equipment';
import { create } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';

for (const tier of ['hero', 'heroPhone'] as const) {
  it(tier + ' keeps the travel coat and every district reward within the dressed mesh budget', () => {
    const hero = create(COURIER, 1, tier),
      gear = newGear();
    const parts: BaseId[] = ['rail-jian', 'arc-bolt-mod', 'plate-coat', 'light-boots', tier === 'hero' ? 'wrist-spring' : 'sister-lens'];
    for (const base of parts) {
      const item = { base, grade: 2 as const, id: gear.next++, level: 6 };
      gear.worn[slotOf(item)] = item;
    }
    const cosmetics = (Object.keys(CHALLENGES) as (keyof typeof CHALLENGES)[]).map(district => ({ district, ...CHALLENGES[district].reward }));
    dressCourier(hero, gear, true, true, true, { best: () => 32, cosmetics });
    expect(hero.triangles).toBeLessThanOrEqual(tier === 'hero' ? 60000 : 25000);
    const cloth = hero.meshes.find(m => m.name === 'cloth') as Mesh;
    const panel = cloth.geometry.getAttribute('panel');
    expect(panel.count).toBe(cloth.geometry.getAttribute('position').count);
    expect(Array.from(panel.array).every(x => x >= 0 && x <= 1)).toBe(true);
    expect(hero.meshes.filter(m => m.name === 'fittings')).toHaveLength(1);
  });

  it(tier + ' the case straps encircle the forearm while turning and striking', () => {
    const h = create(COURIER, 1, tier),
      bag = deliveryCase(h);
    const parts = bag.parcel.children.find(m => m instanceof InstancedMesh) as InstancedMesh;
    const closed = parts.count;
    bag.carry(true, 0);
    expect(parts.count).toBeLessThanOrEqual(parts.instanceMatrix.count);
    const loops = [-1, 1].map(sign => {
      const centre = new Vector3(),
        v = new Vector3(),
        matrix = new Matrix4();
      let n = 0;
      for (let i = closed; i < parts.count; i++) {
        parts.getMatrixAt(i, matrix);
        if (Math.abs(v.setFromMatrixColumn(matrix, 1).length() - 0.011) > 0.0001) continue;
        v.setFromMatrixPosition(matrix);
        if (sign * v.x > 0) {
          n++;
          centre.add(v);
        }
      }
      expect(n).toBeGreaterThanOrEqual(8);
      return centre.divideScalar(n);
    });
    for (let i = 0; i < 34; i++) {
      h.update(1 / 60, {
        pos: { x: -104, y: 250, z: -28 },
        facing: i * 0.038,
        vel: { x: 0, y: 0, z: 0 },
        grounded: true,
        mode: 'move',
        travelling: true,
        armed: true,
        action: { name: 'slash3', t: i / 60 },
      });
      h.group.updateMatrixWorld(true);
      const at = (id: number) => bag.parcel.worldToLocal(h.bones[id].getWorldPosition(new Vector3()));
      const elbow = at(h.rig.id.foreL),
        wrist = at(h.rig.id.handL);
      for (const point of loops) {
        const u = (point.x - elbow.x) / (wrist.x - elbow.x);
        expect(u).toBeGreaterThan(0);
        expect(u).toBeLessThan(1);
        expect(point.distanceTo(new Vector3().lerpVectors(elbow, wrist, u))).toBeLessThan(0.004);
      }
    }
  });
}
