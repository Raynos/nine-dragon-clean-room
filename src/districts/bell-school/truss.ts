import { BRASS, STEEL } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { endOf, heightOf } from '../../zone/rooms/street/gallery';
import { brass, ink, metal, tile } from './ink';
import { gates, plan } from './site';

export function truss(f: Frame): void {
  const { s } = f;
  const limit = endOf(plan), rear = -plan.depth - plan.walk + .19;
  // The chord rests on four deep cantilevers clipped into the round
  // street beneath the iron rail. No piles in the lift well.
  // The old landing at y208 m still needs headroom. Its girder ends at
  // the crossbeam and its neighbour ties back over a lower flight.
  for (const x of [-13.61, -7.04, -2.09, 1.82, gates[1]!.centre, 13.61]) {
    const z = x < -4 ? plan.walk - .083 : Math.sqrt(33.67 ** 2 - x * x) - 23;
    f.block([x - .167, -.512, rear], [x + .167, -.2, z], metal);
    f.block([x - .101, -1.27, rear], [x + .101, -1.097, z], ink);
    for (let j = 0; j <= 8; j++) {
      const b = rear + .08 + (z - rear - .16) * j / 8;
      f.block([x - .079, -1.145, b - .074], [x + .079, -.441, b + .074], STEEL);
      if (!f.phone) s.box([x - .104, -1.052, b - .103], [x + .104, -.941, b + .103], brass);
    }
  }
  for (const z of [rear + .17, -plan.depth - .09, .03, plan.walk - .41])
    f.block([-limit, -.45, z - .097], [limit, -.21, z + .097], ink);
  for (let j = 0; j <= 5; j++) {
    const x = -plan.length / 2 + plan.length * j / 5;
    for (const z of [-plan.depth, 0]) {
      f.block([x - .047, -.18, z - .08], [x + .047, heightOf(plan) - .25, z + .08], ink);
      if (!f.phone) for (const h of [.223, 2.85, 3.644, 6.31])
        s.box([x - .067, h, z - .091], [x + .067, h + .061, z + .091], BRASS);
    }
  }
  const edge = plan.length / 2, h = heightOf(plan) - .143, back = -plan.depth - .167;
  f.block([-edge - .137, h - .136, back - .057], [edge + .137, h, .224], ink, true, true, tile);
  for (const z of [back, .167]) f.rail([-edge, h, z - .047], [edge, h + 1.1, z + .047], ink, z < 0 ? 'z' : 'Z');
  for (const x of [-edge, edge]) f.rail([x - .047, h, back], [x + .047, h + 1.1, .167], ink, x < 0 ? 'x' : 'X');
}
