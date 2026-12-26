// The form of a front from some way off: a room built on to a wall stays within its box, looks outwards and has glass on both long sides.
import { expect, test } from 'vitest';
import { IS, Middle, type Stuck } from '../../src/fronts/middle';

const read = (q: Stuck) => {
  const m = new Middle([0, 0, 0]); m.block(q); const { attrs, index } = m.done(), of = (n: string) => attrs.find((a) => a.name === n)!.array, pos = of('position'), nrm = of('normal'), put = of('aPut'), out = { panes: [] as number[][], far: 0, inward: 0, n: index.length / 3 };
  const c = Math.cos(q[6]), s = Math.sin(q[6]);
  for (let i = 0; i < index.length; i += 6) {
    const v = index[i]!, dx = pos[v * 3]! - q[0], dy = pos[v * 3 + 1]! - q[1], dz = pos[v * 3 + 2]! - q[2], x = dx * c - dz * s, z = dx * s + dz * c; out.far = Math.max(out.far, Math.abs(x) - q[3] / 2, Math.abs(dy) - q[4] / 2, Math.abs(z) - q[5] / 2);
    if (dx * nrm[v * 4]! + dy * nrm[v * 4 + 1]! + dz * nrm[v * 4 + 2]! <= 0) out.inward++; if (put[v * 4] === IS.glass) out.panes.push([nrm[v * 4]! / 127, nrm[v * 4 + 2]! / 127]);
  }
  return out;
};
test.each([[[3, 20, -4, 7.4, 3, 2, 0, 0x909087, 5]], [[3, 20, -4, 2, 5.7, 6, .7, 0x4a6a55, 8]], [[0, 0, 0, 2.3, 2.7, .7, -2.2, 0x704a3a, 11]]] as [Stuck][])('a built-on room %j', (q) => {
  const r = read(q); expect(r.far).toBeLessThan(.04); expect(r.inward).toBe(0); expect(r.panes.length).toBeGreaterThan(1); expect(r.n).toBeLessThan(120);
  const a = q[6] + (q[3] >= q[5] ? 0 : Math.PI / 2), side = (k: number): number => r.panes.filter(([x, z]) => x! * Math.sin(a) * k + z! * Math.cos(a) * k > .95).length; expect(side(1)).toBeGreaterThan(0); expect(side(-1)).toBe(side(1));
});
