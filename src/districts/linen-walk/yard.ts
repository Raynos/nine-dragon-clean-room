// Deep trusses cantilever from the west face of the road. A second pair of
// runners under each floor ties the beams together and carries the stairs.
import { BRASS, STEEL } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { heightOf, type BuiltGallery, STOREY } from '../../zone/rooms/street/gallery';
import { FIRST, kitchens as east, linen as west } from './site';
import { bronze, iron, jade, trim } from './silk';

const top = FIRST - .2;
const roots = [
  { z: -225.2, west: 98.9, rock: 328.44 },
  { z: -211.3, west: 98.9, rock: 326.84 },
  { z: -198.1, west: 98.9, rock: 328.68 },
  { z: -186.3, west: 98.9, rock: 328.62 },
  { z: -173.3, west: 114.5, rock: 328.62 },
];
export function footings(f: Frame): void {
  const { s } = f;
  for (const { z, west: start, rock } of roots) {
    const end = 125.81, low = top - 2.43, count = Math.ceil((end - start) / 2.74);
    f.block([end - .69, rock, z - .47], [end, top, z + .47], iron);
    f.block([start, top - .29, z - .27], [end, top, z + .27], trim);
    f.block([start, low, z - .17], [end, low + .22, z + .17], iron);
    for (let j = 0; j <= count; j++) {
      const u = start + (end - start) * j / count;
      f.block([u - .086, low + .22, z - .105], [u + .086, top - .29, z + .105], iron);
      if (j === count) continue;
      const v = start + (end - start) * (j + 1) / count;
      for (const side of [-.11, .11]) {
        const a = j % 2 ? u : v, b = j % 2 ? v : u;
        const dx = b - a, dy = top - low - .24, halfTurn = Math.atan2(dy, dx) / 2;
        s.tube([[a, low + .12, z + side], [b, top - .12, z + side]], .087, bronze, 4);
        f.street.bodies.push({ x: (a + b) / 2, y: (low + top) / 2, z: z + side, hx: Math.hypot(dx, dy) / 2,
          hy: .064, hz: .064, rot: { x: 0, y: 0, z: Math.sin(halfTurn), w: Math.cos(halfTurn) }, tone: 'wall' });
      }
      s.box([u - .18, low, z - .195], [u + .18, low + .41, z + .195], trim);
    }
  }
  for (const plan of [east, west]) {
    const middle = plan.at[0] - Math.sign(plan.turn) * plan.depth / 2;
    for (const x of [middle - 4.93, middle + 4.93]) {
      const long = plan.length / 2 + 6.1, z = plan.at[2];
      f.block([x - .19, top - .46, z - long], [x + .19, top, z + long], iron);
    }
  }
}

export function frame(f: Frame, g: BuiltGallery): void {
  const { plan: p, limit } = g, { depth, walk } = p, { s } = f;
  const hot = p.wing === 'kitchens', green = hot ? bronze : jade, length = p.length / 2;
  // The bearing piers push out just 11 cm. They never enter a stair port.
  for (const x of [-length, length]) {
    const y = heightOf(p) - .3;
    for (const z of [0, -depth]) {
      s.box([x - .085, 0, z - .11], [x + .085, y, z + .11], trim, { top: BRASS });
      s.tube([[x, .04, z + .146], [x, y - .12, z + .146]], .053, STEEL, 6);
    }
  }
  for (let level = 0; level < p.rows.length; level++) {
    const y = level * STOREY;
    // Seal the joint under the next sill, and the seams between houses.
    for (const z of [0, -depth]) {
      const sign = z ? -1 : 1, a = z + sign * walk;
      s.box([-limit, y - .284, a - .077], [limit, y - .13, a + .077], green);
      s.box([-limit, y - .148, a - .082], [limit, y - .108, a + .082], hot ? BRASS : STEEL);
    }
    s.box([-length, y + 3.111, -depth - .034], [length, y + 3.225, .034], trim, { skip: 'Yy' });
    for (const q of g.sites) {
      if (Math.abs(q.foot[1] - p.at[1] - y) > .001) continue;
      const x = (p.at[2] - q.foot[2]) * Math.sign(p.turn) - q.wide / 2 - .16;
      s.box([x - .04, y - .17, -depth - .054], [x + .04, y + 3.22, .054], green);
    }
    for (const sign of [-1, 1]) {
      const x = sign * (limit - .14), front = sign < 0, z = front ? .13 : -depth - .13;
      // A row of brass punches on the end post gives the storey at a glance.
      s.box([x - .074, y, z - .157], [x + .074, y + 1.85, z + .157], green);
      for (let i = 0; i <= level; i++) {
        const h = y + 1.14 + i * .131;
        s.box([x - .082, h, z - .103], [x + .082, h + .045, z + .103], BRASS);
      }
    }
  }
}
