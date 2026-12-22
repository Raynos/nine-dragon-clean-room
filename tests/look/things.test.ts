import { describe, expect, it } from 'vitest';
import type { Shape } from '../../src/look/parts/shape';
import { LOOKS, piece, sizeOf } from '../../src/look/things/all';
import { LEAST } from '../../src/look/things/make';
import { inside } from './inside';

/** what sticks out of its size (a head board may stand over a low bed, but no higher than a table: .92), and what of its size it leaves empty, in metres */
export const fit = (s: Shape, [w, d, h]: readonly [number, number, number]): { out: number; empty: number } => {
  const b = s.build().boundingBox!, out = Math.max(b.max.x - w / 2, -w / 2 - b.min.x, b.max.z - d / 2, -d / 2 - b.min.z, b.max.y - Math.max(h, .85), -b.min.y);
  return { out, empty: Math.max(w - (b.max.x - b.min.x), d - (b.max.z - b.min.z), h - b.max.y) };
};

describe('shared furniture', () => {
  for (const l of LOOKS) it(`${l.kind}: ${l.name}`, () => {
    for (const seed of [1, 2, 3]) {
      const s = piece(l, seed), f = fit(s, sizeOf(l));
      expect(f.out, 'sticks out').toBeLessThan(l.kind === 'plant' ? .12 : .07); expect(f.empty, 'is smaller than the sheet says').toBeLessThan(.2);
      expect(inside(s), 'faces turned inwards').toBeLessThan(.012);
    }
    const near = piece(l).triangles, street = piece(l, 1, LEAST.street).triangles, far = piece(l, 1, LEAST.far).triangles;
    expect(near, 'triangles').toBeLessThan(4200); expect(street).toBeLessThan(Math.max(near * .95, 260)); expect(far).toBeLessThan(street + 1); expect(far, 'nothing left of it').toBeGreaterThan(3);
  });
  it('would catch a piece larger than its place', () => expect(fit(piece(LOOKS[0]), [1, 1, .5]).out).toBeGreaterThan(.2));
  it('has no two of one name', () => expect(new Set(LOOKS.map((l) => l.name)).size).toBe(LOOKS.length));
});
