// What the people of the street carry is worked out once: each new crowd made all of it anew, in one picture of 90 ms (src/crowd/things.ts).
import { expect, it } from 'vitest';
import { Things } from '../../src/crowd/things';

it('gives a second crowd the same shapes without working them out again, and buffers of its own', () => {
  const a = new Things(4), b = new Things(9); expect(b.meshes.length).toBe(a.meshes.length); expect(a.meshes.length).toBeGreaterThan(3);
  a.meshes.forEach((m, i) => { for (const k of ['position', 'normal', 'aCol', 'aHow']) { const x = m.geometry.getAttribute(k)!, y = b.meshes[i]!.geometry.getAttribute(k)!; expect(x.count, m.name).toBeGreaterThan(0); expect(y).not.toBe(x); expect(y.array).toBe(x.array); } });
});
