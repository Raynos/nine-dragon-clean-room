// The looks of second gangs and strong ones (src/foes/looks): sound bodies inside their budget, no long necks, things in their hands as long as their kind's.
import { Box3, Vector3, type Mesh, type Object3D } from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { bodiesOf, thingOf } from '../../src/foes/clips/things';
import { FOE_CLIPS } from '../../src/foes/clips';
import { OWN } from '../../src/foes/kinds';
import { LOOKS, lookOf } from '../../src/foes/looks';
import { create, type Hero } from '../../src/hero/hero';

/** near, with all he wears but not what he carries: the budget of everybody who is no guard */
const MOST = 15_000, CARRIED = 1_600;
const made = (kind: string, look: string, n: number): Hero => { const r = bodiesOf(kind, look).roles[n]!; return create(r.params, r.seed, 'npc', { outfit: { ...r.outfit, held: null }, fittings: r.fittings }); };
/** how far up out of the fist it goes, for a man of 1.75 m */
const reach = (h: Hero): number => { const box = new Box3(), one = new Box3(); h.sockets.gripR.children.forEach((o: Object3D) => { const g = (o as Mesh).geometry; if (!g) return; o.updateMatrix(); g.computeBoundingBox(); box.union(one.copy(g.boundingBox!).applyMatrix4(o.matrix)); }); return box.max.y / h.body.s; };

describe('the looks', () => {
  for (const [name, look] of Object.entries(LOOKS)) it(name, () => {
    expect(Object.keys(look.by).length).toBeGreaterThan(0);
    for (const [kind, dress] of Object.entries(look.by)) dress.roles.forEach((role, n) => {
      expect(OWN[kind], kind).toBeTruthy(); expect(FOE_CLIPS[kind], kind).toBeTruthy();
      const h = made(kind, name, n), v = new Vector3(), { m } = h.rig;
      expect(h.triangles, `${name} ${kind} ${n}`).toBeLessThan(MOST); expect(h.meshes.length).toBeLessThanOrEqual(4); expect(role.params.neck ?? 0, 'the neck').toBeLessThanOrEqual(0.02);
      for (const mesh of h.meshes) { const p = (mesh as Mesh).geometry.attributes.position!; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p as never, i); if (!(v.length() < 3)) throw new Error(`${name} ${mesh.name}: a point at ${v.toArray().join()}`); } }
      expect(m.headY).toBeGreaterThan(m.shY);
      thingOf(kind, h, name);
      if (!dress.holds) return; let tris = 0; h.sockets.gripR.traverse((o) => { const { geometry: g } = o as Mesh; if (g) tris += (g.index?.count ?? g.attributes.position!.count) / 3; }); expect(tris).toBeLessThan(CARRIED);
      // (its reach is what the player reads)
      const plain = create(role.params, role.seed, 'npc', { outfit: { ...role.outfit, held: null } }); thingOf(kind, plain); expect(Math.abs(reach(h) - reach(plain)), `${name}: ${reach(h).toFixed(2)} m, a ${kind} has ${reach(plain).toFixed(2)}`).toBeLessThan(0.09);
    });
  });
  it('is worn only by a kind it is made for, and says so', () => {
    const said = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(lookOf('doorman', 'spear')).toBeNull(); expect(lookOf('nobody', 'spear')).toBeNull(); expect(said).toHaveBeenCalledTimes(2); said.mockRestore();
    expect(bodiesOf('spear', 'doorman').roles).toBe(bodiesOf('spear').roles); expect(lookOf('doorman', 'dashsword')).toBe(LOOKS.doorman!.by.dashsword);
  });
});
