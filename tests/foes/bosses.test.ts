// The district bosses' bodies, and Luk's things with the measures his fight is written against.
import { describe, expect, it } from 'vitest';
import { Box3, Vector3, type Mesh, type Object3D } from 'three/webgpu';
import { LUK, lukThings, TSANG, type Boss } from '../../src/foes/bosses/bodies';
import { COLLECTOR, collectorPlate, MARSHAL, marshalShield } from '../../src/foes/bosses/elites';
import { SHEK, shekStrap, STRAP } from '../../src/foes/bosses/shek-body';
import { farForm } from '../../src/hero/far';
import { create, type Hero } from '../../src/hero/hero';

const made = (r: Boss): Hero => create(r.params, r.seed, 'npc', { outfit: r.outfit, fittings: r.fittings });
const size = (o: Object3D): Box3 => { o.updateMatrixWorld(true); return new Box3().setFromObject(o); };

describe('the district bosses', () => {
  it('cost no more than anybody else', () => {
    for (const [name, r] of [['Luk', LUK], ['Tsang', TSANG], ['Shek', SHEK]] as const) { const b = made(r), far = farForm(b); expect(b.triangles, name).toBeLessThanOrEqual(15000); expect(far, `${name}, far`).toBeLessThanOrEqual(11000); }
  });

  it('have no hole in them: every corner is a number, and every skinned one moves with something', () => {
    for (const r of [LUK, TSANG, SHEK]) for (const m of made(r).meshes as Mesh[]) {
      const { position, normal, skinWeight } = m.geometry.attributes;
      expect(Array.from(position.array).every(Number.isFinite) && Array.from(normal.array).every(Number.isFinite)).toBe(true);
      if (skinWeight) for (let i = 0; i < skinWeight.count; i++) expect(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)).toBeGreaterThan(0.98);
    }
  });

  it('Luk\'s pole, cans and ropes have their names, their size and their origin', () => {
    const t = lukThings(made(LUK)), d = new Vector3();
    expect([t.pole, t.canLeft, t.canRight, t.ropeLeft, t.ropeRight, t.towelLeft, t.towelRight].map((o) => o.name)).toEqual(['pole', 'can-left', 'can-right', 'rope-left', 'rope-right', 'towel-left', 'towel-right']);
    const pole = size(t.pole); pole.getSize(d);
    expect(d.x).toBeCloseTo(2.4, 1); expect(d.y).toBeLessThan(0.06); expect(pole.min.x + pole.max.x).toBeCloseTo(0, 2);
    const rope = size(t.ropeLeft); expect(rope.max.y).toBeCloseTo(0, 2); expect(rope.min.y).toBeCloseTo(-0.55, 2);
    const can = size(t.canLeft); can.getSize(d); expect(d.x).toBeCloseTo(0.27, 1); expect(d.y).toBeLessThan(0.52); expect(can.max.y).toBeLessThan(0.03);
  });

  it('the Collector\'s plate and the Marshal\'s shield are pieces of their own', () => {
    const c = made(COLLECTOR), whole = c.triangles, plate = collectorPlate(c), m = made(MARSHAL), s = marshalShield(m);
    expect(plate.name).toBe('plate'); expect(plate.skeleton).toBe(c.skeleton); expect(whole).toBeLessThanOrEqual(16500); expect(c.triangles - whole).toBeLessThanOrEqual(2600);
    m.group.updateMatrixWorld(true); s.follow(); expect(s.shield.name).toBe('shield'); expect(s.shield.parent).toBe(m.group); expect(m.triangles).toBeLessThanOrEqual(22500);
    const at = size(s.shield), d = at.getSize(new Vector3()); expect(d.y).toBeGreaterThan(1.1); expect(at.min.z).toBeGreaterThan(-0.1);
  });

  it('Shek\'s strap goes where it is laid, flat and a hand wide', () => {
    const s = shekStrap(); s.lay((u, p) => { p.set(0, 0.5, u * STRAP.long); }); const p = s.mesh.geometry.attributes.position, n = s.mesh.geometry.attributes.normal; let near = Infinity, far = -Infinity, half = 0;
    for (let i = 0; i < p.count; i++) { near = Math.min(near, p.getZ(i)); far = Math.max(far, p.getZ(i)); half = Math.max(half, Math.abs(p.getX(i))); expect(p.getY(i)).toBeCloseTo(0.5, 5); expect(n.getY(i)).toBeCloseTo(1, 5); }
    expect(near).toBeCloseTo(0, 5); expect(far).toBeCloseTo(5, 5); expect(half * 2).toBeCloseTo(STRAP.wide, 5); s.wet.value = 0;
  });

  it('his towel lies on the one shoulder or on the other', () => {
    const b = made(LUK), t = lukThings(b); b.group.updateMatrixWorld(true);
    expect([t.towelLeft.visible, t.towelRight.visible]).toEqual([true, false]);
    const l = size(t.towelLeft).getCenter(new Vector3()), r = size(t.towelRight).getCenter(new Vector3());
    expect(l.x).toBeGreaterThan(0.08); expect(r.x).toBeLessThan(-0.08); expect(l.y).toBeGreaterThan(1.2);
  });
});
