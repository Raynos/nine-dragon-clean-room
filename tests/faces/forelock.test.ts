import { readFileSync } from 'node:fs';
import { Ray, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { geometry, type Head } from '../../src/faces/file';
import { forelock } from '../../src/faces/forelock';

function ho(): Head {
  const read = (name: string) => readFileSync(new URL('../../src/faces/heads/ho/' + name, import.meta.url));
  const binary = (name: string) => new Uint8Array(read(name + '.bin')).buffer;
  return { file: JSON.parse(read('head.json').toString()),
    data: { play: binary('play'), close: binary('close') } } as unknown as Head;
}

it('keeps the same locks on the brow when the close head arrives', () => {
  const tips = (close: boolean) => {
    const g = forelock(close), a = g.attributes;
    const out: string[] = [], locks = new Set<number>();
    let lowest = Infinity, widest = 0;
    expect(g.index!.count / 3).toBeLessThan(close ? 1800 : 430);
    for (let i = 0; i < a.position.count; i++) {
      expect(a.skinIndex.getX(i)).toBe(1);
      expect(a.skinWeight.getX(i)).toBe(1);
      const lock = Math.round(a.strip.getZ(i) * 7);
      locks.add(lock);
      if (a.strip.getY(i) === 1) {
        lowest = Math.min(lowest, a.position.getY(i));
        if (i % 2) widest = Math.max(widest, a.position.getX(i) - a.position.getX(i - 1));
        out.push([a.position.getX(i), a.position.getY(i), a.position.getZ(i), lock].join('/'));
      }
    }
    // A tapered tip leaves room for the rising brow on "please".
    expect(lowest).toBeGreaterThan(.017);
    expect(widest).toBeLessThan(.0006);
    // Readers see the same locks in both sizes, plus thread-thin
    // individual strands. A solid strand must not stand in for a lock.
    expect(locks).toEqual(new Set([0, 1, 2, 3, 7]));
    return out;
  };
  const coarse = tips(false), fine = new Set(tips(true));
  expect(coarse.length).toBeGreaterThan(50);
  expect(coarse.every(k => fine.has(k))).toBe(true);
});

it.each(['play', 'close'])('plants the roots in the %s scalp with the tips falling just above the brow', size => {
  const skin = geometry(ho(), size, false), p = skin.attributes.position, id = skin.index!.array;
  const a = forelock(size === 'close').attributes;
  const v = new Vector3(), ray = new Ray(new Vector3(), new Vector3(0, 0, -1));
  const triangles: Vector3[][] = [];
  for (let i = 0; i < id.length; i += 3) {
    const face = [0, 1, 2].map(n => new Vector3().fromBufferAttribute(p, id[i + n]));
    if (face.some(w => w.y > .009 && w.z > -.04)) triangles.push(face);
  }
  let low = Infinity, high = -Infinity, roots = 0;
  for (let i = 0; i < a.position.count; i += 2) {
    const root = a.strip.getY(i) === 0;
    if (!root && a.strip.getY(i) !== 1) continue;
    ray.origin.fromBufferAttribute(a.position, i).lerp(v.fromBufferAttribute(a.position, i + 1), .5);
    const z = ray.origin.z; ray.origin.z = .15;
    let depth = -Infinity;
    for (const [x, y, z] of triangles) if (ray.intersectTriangle(x, y, z, false, v)) depth = Math.max(depth, v.z);
    if (root) { if (z <= depth) roots++; }
    else { low = Math.min(low, z - depth); high = Math.max(high, z - depth); }
  }
  expect(roots).toBe(size === 'close' ? 126 : 42);
  expect(low).toBeGreaterThan(0);
  expect(high).toBeLessThan(.008);
});
