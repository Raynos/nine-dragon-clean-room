import { expect, it } from 'vitest';
import { Ray, Triangle, Vector3 } from 'three/webgpu';
import { make } from '../../src/crowd/cut';
import { MAT } from '../../src/hero/geo';
import { tailor, type Order } from '../../src/town/tailor';
import { cityRoster } from '../../src/crowd/wardrobe';

function profile(person: Order) {
  const { geo: g, marks } = tailor({ ...person, figure: undefined }, { street: true }).head;
  const mm = 1000 / marks.hk!;
  return [1, -1].map(sign => {
    const heights: number[] = [], widths: number[] = [], reach: number[] = [];
    for (let i = 0; i < g.mat.length; i++) {
      if (g.mat[i] !== MAT.face || g.uv1[2 * i] !== .004 || g.uv1[2 * i + 1] !== .004) continue;
      const x = (g.pos[3 * i] - marks.origin!.x) * sign * mm;
      if (x < 53) continue;
      const y = (g.pos[3 * i + 1] - marks.origin!.y) * mm, z = (g.pos[3 * i + 2] - marks.origin!.z) * mm;
      heights.push(y);
      widths.push(z + .22 * y);
      reach.push(x);
    }
    const top = Math.max(...heights), bottom = Math.min(...heights);
    return { top, bottom, height: top - bottom, width: Math.max(...widths) - Math.min(...widths), outer: Math.max(...reach) };
  });
}

it('shapes paired ears to the sitter, with a small difference in projection on the two sides', () => {
  const length: number[] = [];
  for (const resident of cityRoster().slice(0, 12)) {
    const [left, right] = profile(resident);
    expect(left.height).toBeGreaterThan(48);
    expect(left.height).toBeLessThan(75);
    expect(left.width).toBeGreaterThan(24);
    expect(left.width).toBeLessThan(39);
    expect(Math.abs(left.outer - right.outer)).toBeGreaterThan(.02);
    expect(Math.abs(left.outer - right.outer)).toBeLessThan(3);
    expect(Math.abs(left.height - right.height)).toBeLessThan(2.5);
    length.push(left.height);
  }
  expect(Math.max(...length) - Math.min(...length)).toBeGreaterThan(4);
});

it('lengthens the lobule with age without scaling the whole ear', () => {
  const who = cityRoster()[3];
  const age = (n: number) => profile({ ...who, params: { ...who.params, age: n } })[0];
  const grown = age(28), elder = age(75);
  expect(grown.bottom - elder.bottom).toBeGreaterThan(2);
  expect(Math.abs(elder.top - grown.top)).toBeLessThan(1.5);
});

it('keeps the upper ear folds in front of the temple at conversational distance', async () => {
  for (const o of cityRoster().filter(a => ['bun 4', 'porter 8', 'granny 10'].includes(a.key))) {
    const { body: b } = await make({ ...o, figure: undefined });
    const at = (i: number) => new Vector3().fromArray(b.pos, 3 * i);
    const front = new Set<number>(), head: Triangle[] = [];
    for (let i = 0; i < b.idx.length; i += 3) {
      const a = b.idx[i], c = b.idx[i + 1], d = b.idx[i + 2];
      if (a < b.head[0] || a >= b.head[1] || Math.floor(b.mat[a]) !== MAT.face) continue;
      if (Math.abs(b.uv1[2 * a] - .004) < .0001) {
        for (const v of [a, c, d]) {
          const u = b.uv[2 * v] / .017, h = b.uv[2 * v + 1] / .031;
          if (h > .25 && u < .03 && Math.hypot(u, h) < .84 && b.col[4 * v + 3] < .9999) front.add(v);
        }
      } else head.push(new Triangle(at(a), at(c), at(d)));
    }
    let gap = Infinity;
    for (const v of front) {
      const p = at(v), sign = Math.sign(p.x), hit = new Vector3();
      const ray = new Ray(p.clone().setX(sign * .15), new Vector3(-sign, 0, 0));
      for (const f of head) if (ray.intersectTriangle(f.a, f.b, f.c, false, hit))
        gap = Math.min(gap, sign * (p.x - hit.x));
    }
    expect(front.size, o.key).toBeGreaterThan(10);
    expect(gap, o.key).toBeGreaterThan(.00025);
  }
});
