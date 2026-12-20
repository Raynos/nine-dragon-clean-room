import { expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { Geo, PackedGeo } from '../../src/look/geo';
import { Kit } from '../../src/look/kit';
import { SIGNS } from '../../src/look/signs';
import { BAYS, streetCases } from '../../src/look/street-cases';
import { STREET, STREET_DOORS, COVERED_ROAD } from '../../src/look/street-plan';
import { lookTier } from '../../src/look/tier';
import { TIERS } from '../../src/render/tier';

it('keeps the phone’s material attributes in a vertex format the backend can upload', () => {
  const g = new Geo().color(.31, .57, .83).at(0, 0, 0, .42).box(.69, 1.25, 2.7).pop();
  const reference = g.build(), gl = g.build('webgl'), gpu = g.build('webgpu');
  const native = typeof Float16Array === 'function';
  try {
    vi.stubGlobal('Float16Array', undefined);
    const fallback = g.build('webgpu');
    for (const key of ['normal', 'aCol', 'aFace']) {
      const a = gl.getAttribute(key), b = gpu.getAttribute(key), full = reference.getAttribute(key);
      expect(fallback.getAttribute(key).array).toEqual(full.array);
      expect(a.array).toBeInstanceOf(Uint16Array);
      expect(b.array.constructor.name).toBe(native ? 'Float16Array' : 'Float32Array');
      const read = ['getX', 'getY', 'getZ', 'getW'] as const;
      for (let i = 0; i < a.count; i++) for (const get of read.slice(0, full.itemSize)) {
        expect(b[get](i)).toBe((native ? a : full)[get](i));
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it('packs merged phone scenery at the same precision and index order', () => {
  const part = new Geo().color(.31, .57, .83).box(.69, 1.25, 2.7);
  const matrix = new THREE.Matrix4().makeRotationY(.37).scale(new THREE.Vector3(0.7, 1.5, 2)).setPosition(24, 72, -3);
  const reference = new Geo().add(part).add(part, matrix).build('webgl');
  const merged = new PackedGeo();
  merged.add(part);
  merged.add(part, matrix);
  const result = merged.build();
  expect(result.index!.array).toEqual(reference.index!.array);
  for (const [key, attr] of Object.entries(reference.attributes)) {
    expect(result.getAttribute(key).array).toEqual(attr.array);
  }
});

it('only dresses solid walls, leaving all shop entrances and side streets open', () => {
  expect(BAYS.length).toBe(11);
  for (const b of BAYS) {
    const wall = b.out === 1 ? STREET.left : STREET.right;
    expect(COVERED_ROAD.boxes.some(a => a.shade === 'mass' && a.x - a.hx <= b.lo && a.x + a.hx >= b.hi
      && Math.abs(a.z + b.out * a.hz - wall) < 1e-5), b.kind).toBe(true);
    for (const a of COVERED_ROAD.shops) {
      if (a.wall === wall) expect(a.x + a.width / 2 < b.lo || a.x - a.width / 2 > b.hi, a.id).toBe(true);
    }
    for (const d of STREET_DOORS) {
      if (d.z === wall) expect(d.x1 < b.lo || d.x0 > b.hi, d.id).toBe(true);
    }
    for (const a of BAYS) {
      if (a !== b && a.out === b.out) expect(a.hi < b.lo || b.hi < a.lo).toBe(true);
    }
  }
});

it.each(['desktop', 'phone'] as const)('keeps every %s fixture within the wall clearance, even below the stairs', name => {
  const g = new Geo(), tier = lookTier(TIERS[name]), chunk = new Kit(tier, {}).chunk();
  // Check every corner against the same three-dimensional envelope as the hardware.
  const fits = (x: number, y: number, z: number) => BAYS.some(b => {
    const projection = b.out * (z - (b.out === 1 ? STREET.left : STREET.right));
    return projection >= -1e-6 && projection <= .17 && x >= b.lo - 1e-6 && x <= b.hi + 1e-6
      && y >= 0 && y < (b.kind === 'cobbler' ? 3.18 : 3.5);
  });
  let signs = 0;
  streetCases({tier, sign(_, id, m, h, opt) {
    const s = SIGNS.find(a => a.id === id)!;
    expect(s?.style, id).toBe('paint');
    expect([...s.text]).toHaveLength(2);
    // The painted two-character boards use 94px cells with a 22px margin on each edge.
    const half = h * (s.vertical ? 138 / 232 : 232 / 138) / 2;
    const [x, y, z] = m.elements.slice(12, 15);
    for (const dx of [-half, half]) for (const dy of [-h/2,h/2]) for (const side of [-1, 1]) {
      expect(fits(x+dx, y-250+dy, z+side*opt!.depth!/2), id).toBe(true);
    }
    signs++;
  }}, chunk, g, 250);
  expect(signs).toBe(13);
  expect(g.triangleCount).toBeGreaterThan(0);
  expect(g.triangleCount).toBeLessThan(name === 'phone' ? 4500 : 9800);
  const bad: number[][] = [];
  for (let i=0; i<g.pos.length; i+=3) {
    if (!fits(g.pos[i], g.pos[i+1], g.pos[i+2])) bad.push(g.pos.slice(i,i+3));
  }
  expect(bad.slice(0,4)).toEqual([]);
});
