import { expect, it, vi } from 'vitest';
import { paperBody } from '../../src/districts/dragon-gate/carp-paper';
import { Flight, SCHOOL } from '../../src/districts/dragon-gate/carp-flight';
import { Carp } from '../../src/districts/dragon-gate/carp';

it('builds the school for collision surveys with a document but no canvas paths', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
  vi.stubGlobal('Path2D', undefined);
  try {
    const school = new Carp(false);
    expect(school.mesh.geometry.instanceCount).toBe(SCHOOL);
    school.dispose();
  } finally { vi.unstubAllGlobals(); }
});

it('keeps the cane, eyes, crests, painted shell and streamers in a single indexed batch', () => {
  for (const phone of [false, true]) {
    const g = paperBody(phone);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(min.z).toBeLessThan(-4.4);
    expect(max.z).toBeGreaterThan(2.6);
    expect(max.y).toBeGreaterThan(1.32);
    expect(min.x).toBeLessThan(-1.3);
    const n = g.getAttribute('position').count;
    const ink = g.getAttribute('uv');
    for (const a of Object.values(g.attributes)) {
      expect(a.count).toBe(n);
      expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
    }
    expect(Array.from(ink.array).every(x => x >= 0 && x <= 1)).toBe(true);
    expect(g.index!.count / 3 * SCHOOL).toBeLessThan(phone ? 18_000 : 44_000);
    expect(Math.max(...Array.from(g.index!.array))).toBeLessThan(n);
    expect(g.groups).toHaveLength(0);
    g.dispose();
  }
});

it('mounts two counter-rotating fans clear of the belly and inside their guards', () => {
  for (const phone of [false, true]) {
    const g = paperBody(phone), p = g.getAttribute('position'), ids = g.getAttribute('aPress');
    for (const e of [-1, 1]) {
      let radius = 0;
      for (let i = 0; i < p.count; i++) {
        if (ids.getZ(i) !== 2 * e) continue;
        expect(p.getY(i)).toBeLessThan(-.97);
        radius = Math.max(radius, Math.hypot(p.getX(i) - .43 * e, p.getZ(i) - .26));
      }
      expect(radius).toBeGreaterThan(.19);
      expect(radius).toBeLessThan(.222);
    }
    g.dispose();
  }
});

it('moves the pilot light with a real fish in the well and releases the mesh when the district leaves', () => {
  const carp = new Carp(false);
  const f = new Flight();
  const at = carp.lamp.clone();
  // Rendering to compile shaders under the cover must not consume the
  // arrival of the leading fish before the player can see it.
  for (let i = 0; i < 120; i++) carp.advance(1 / 30, undefined, true);
  expect(carp.lamp.distanceTo(at)).toBe(0);
  const mesh = carp.mesh, geometry = mesh.geometry;
  const first = geometry.getAttribute('iAt');
  expect(geometry.instanceCount).toBe(SCHOOL);
  expect(mesh.material.name).toBe('Dragon Gate, paper carp');
  for (let i = 0; i < 65; i++) {
    carp.advance(1 / 60);
    f.move(1 / 60);
  }
  expect(carp.lamp.distanceTo(at)).toBeGreaterThan(1);
  expect(carp.lamp.distanceTo(f.rig(0).at)).toBeLessThan(1.1);
  expect(first.getY(0)).toBeCloseTo(f.rig(0).at.y - mesh.position.y, 3);
  let disposed = 0;
  mesh.material.addEventListener('dispose', () => { disposed++; });
  geometry.addEventListener('dispose', () => { disposed++; });
  carp.dispose();
  expect(disposed).toBe(2);
});
