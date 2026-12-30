// What the people of the street carry is worked out once: each new crowd made all of it anew, in one picture of 90 ms (src/crowd/things.ts).
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Things } from '../../src/crowd/things';
import { givesWay } from '../../src/town/clearing';

it('gives a second crowd the same shapes without working them out again, and buffers of its own', () => {
  const a = new Things(4), b = new Things(9); expect(b.meshes.length).toBe(a.meshes.length); expect(a.meshes.length).toBeGreaterThan(3);
  a.meshes.forEach((m, i) => { for (const k of ['position', 'normal', 'aCol', 'aHow']) { const x = m.geometry.getAttribute(k)!, y = b.meshes[i]!.geometry.getAttribute(k)!; expect(x.count, m.name).toBeGreaterThan(0); expect(y).not.toBe(x); expect(y.array).toBe(x.array); } });
});

it('fades each item about its own carrier when the lens passes behind a stall', () => {
  const things = new Things(2);
  const feet = [[16.75, 250.03, 115.45], [7, 251, 112]] as const;
  for (const [x, y, z] of feet) {
    things.held('mandarin', null, x, y, z, -Math.PI / 2, 1.63, [1, 1, 1]);
    things.held('pole', null, x, y, z, .74, 1.82, [1, 1, 1]);
  }
  things.end();
  for (const name of ['mandarin', 'pole']) {
    const mesh = things.meshes.find(m => m.name === name)!;
    const at = mesh.geometry.getAttribute('iAt')!;
    expect(at).toBeDefined();
    for (const [i, p] of feet.entries()) {
      expect(at.getX(i)).toBeCloseTo(p[0], 4);
      expect(at.getY(i)).toBeCloseTo(p[1], 4);
      expect(at.getZ(i)).toBeCloseTo(p[2], 4);
    }
    const mask = givesWay(new MeshStandardNodeMaterial(), 'figure').maskNode;
    expect(mask).toBeTruthy();
    expect((mesh.material as MeshStandardNodeMaterial).maskNode).toBe(mask);
  }
});
