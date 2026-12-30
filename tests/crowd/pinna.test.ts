import { expect, it } from 'vitest';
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
