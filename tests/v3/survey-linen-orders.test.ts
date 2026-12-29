import { describe, expect, it } from 'vitest';
import { orders } from '../../src/districts/linen-walk/orders';
import { houses } from '../../src/districts/linen-walk/rooms';
import { goods, sample } from '../../src/districts/linen-walk/samples';
import { rooms } from '../../src/districts/linen-walk/site';
import { Shape } from '../../src/look/parts/shape';
import { StreetFrame } from '../../src/zone/rooms/street/build';
import { depthOf } from '../../src/zone/rooms/street/plan';

interface Point { x: number; y: number; z: number; colour: number }
function points(s: Shape) {
  const g = s.build(), p = g.getAttribute('position'), tint = g.getAttribute('aTint'), rows: Point[] = [];
  for (let i = 0; i < p.count; i++) {
    const c = tint.array, j = 4 * i;
    rows.push({ x: p.getX(i), y: p.getY(i), z: p.getZ(i), colour: (c[j]! << 16) + (c[j + 1]! << 8) + c[j + 2]! });
  }
  g.dispose();
  return rows;
}

// A sample changes side at the back but the pieces and their stains are
// the same. Match the actual emitted vertices independently of translation.
function contained(sample: Point[], whole: Point[]) {
  const a = sample[0]!;
  return whole.some((b, i) => a.colour === b.colour && sample.every((p, j) => {
    const q = whole[i + j];
    return q && p.colour === q.colour && Math.max(Math.abs(q.x - b.x - p.x + a.x),
      Math.abs(q.y - b.y - p.y + a.y), Math.abs(q.z - b.z - p.z + a.z)) < .00001;
  }));
}

describe.each([false, true])('Four Towers order windows (phone %s)', phone => {
  it('pairs sixty different orders and twenty open front and back signs within the original batch', () => {
    const addresses = new Set<string>(), signs = new Set<string>();
    let total = 0;
    for (const [index, q] of rooms.entries()) {
      const f = new StreetFrame(phone), spec = sample(q);
      f.local([0, 0, 0], 0, a => orders(a, q, houses()[index]!.made.line.seed));
      total += f.s.triangles;
      expect(f.s.lamps.length + f.near.triangles + f.wet.triangles + f.bodies.length, q.id).toBe(0);
      const rows = points(f.s), front: Point[] = [], back: Point[] = [];
      for (const p of rows) {
        const rear = p.z < -1, face = rear ? { ...p, x: -p.x, z: -depthOf(q) - p.z } : p;
        if (face.z < -.0221 || face.z > (q.rear ? .858 : .27001) || Math.abs(face.x) >= q.wide / 2 ||
          face.y < 0 || face.y >= q.high || !Number.isFinite(face.x + face.y + face.z))
          throw Error(q.id + ' outside the ledge at ' + JSON.stringify(face));
        if ((!rear || q.rear) && Math.abs(face.x) <= q.hole.wide / 2 + .12)
          throw Error(q.id + ' covers the opening');
        if (!rear && q.purpose === 'secret' && face.x > 0)
          throw Error(q.id + ' occupies the return shelf');
        (rear ? back : front).push(face);
      }
      if (q.rear) {
        expect(front.length, q.id).toBeGreaterThan(24);
        expect(front.length).toBe(back.length);
        signs.add(JSON.stringify(front.map(p => [Math.abs(p.x), p.y, p.z, p.colour])));
      } else {
        const detail = new Shape();
        goods(detail, spec, phone);
        const mark = points(detail);
        expect(mark.length, q.id).toBeGreaterThan(20);
        expect(contained(mark, front) && contained(mark, back), q.id).toBe(true);
        addresses.add(JSON.stringify(mark));
      }
    }
    expect([addresses.size, signs.size]).toEqual([60, 20]);
    expect(total).toBeLessThan(phone ? 15809 : 20050);
  });
});
