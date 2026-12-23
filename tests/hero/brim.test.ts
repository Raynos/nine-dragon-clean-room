import { describe, expect, it } from 'vitest';
import { Texture, Vector3 } from 'three/webgpu';
import { CUT, cutBrim, isCut, left, mendBrim } from '../../src/hero/brim';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';

describe('the slice out of his straw hat', () => {
  const hero = create(HIM.params, HIM.seed, 'heroPhone', { face: new Texture() }), part = hero.costume.find((c) => c.part === 'hat')!, mesh = hero.meshes.find((m) => m.name === part.mesh) as unknown as { geometry: { attributes: Record<string, { array: Float32Array; getX(i: number): number; getY(i: number): number; getZ(i: number): number }> } };
  const pos = mesh.geometry.attributes.position, before = pos.array.slice(); hero.group.updateMatrixWorld(true);
  const slice = cutBrim(hero)!, R = hero.brim!.radius * hero.rig.m.hk;
  it('leaves nothing of the brim in the wedge, and all of it elsewhere', () => {
    let out = 0; const eye = hero.rig.m.headY;
    for (let v = part.first; v < part.end; v++) { const x = pos.getX(v), z = pos.getZ(v), a = Math.atan2(x, z), r = Math.hypot(x, z); if (pos.getY(v) > eye + 0.05 && Math.abs(a - CUT.at) < CUT.half * 0.5) expect(r / R).toBeLessThan(0.75); if (r > 0.95 * R) out++; }
    expect(out).toBeGreaterThan(60); expect(left(CUT.at)).toBeLessThan(0.4); expect(left(0)).toBe(1);
  });
  it('touches only the hat', () => { for (let i = 0; i < before.length; i++) if (i < part.first * 3 || i >= part.end * 3) expect(pos.array[i]).toBe(before[i]); });
  it('gives the slice where it was cut: in front of his left eye, at the height of the brim', () => {
    const at = slice.position, size = new Vector3(); slice.geometry.computeBoundingBox(); slice.geometry.boundingBox!.getSize(size);
    expect(at.x).toBeGreaterThan(0.05); expect(at.z).toBeGreaterThan(0.1); expect(Math.abs(at.y - hero.rig.m.H)).toBeLessThan(0.15); expect(size.length()).toBeGreaterThan(0.1); expect(size.length()).toBeLessThan(0.35);
  });
  it('is cut once, however often it is asked for, and whole again afterwards', () => { const now = pos.array.slice(); cutBrim(hero); expect(pos.array).toEqual(now); expect(isCut(hero)).toBe(true); mendBrim(hero); expect(pos.array).toEqual(before); expect(isCut(hero)).toBe(false); });
});
