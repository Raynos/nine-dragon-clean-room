// The original truss remains load bearing. The street replaces its scattered roof kit.
import { BRASS, dye } from '../../look/things/make';
import { hash2 } from '../../core/rng';
import type { Shapes } from '../../zone/city/shapes';
import { Frame, FLAME, IRON, JADE, TILE } from './kit';
import { bend, HIGH } from './site';
import { gangway } from './stair';
import { catchWalk, WEB } from './net';
import { drying } from './screens';
import { scullery } from './kitchen';
import { pavilion } from './pavilion';
import { east } from './east';
import { line } from './line';

function deck(f: Frame): void {
  const { s, wet } = f;
  // A central run of unbroken paving. A wheel with an iron rim left one brighter groove.
  for (let i = 0; i < 18; i++) {
    const a = 52.24 + i * 2.36, b = a + 2.352;
    const paint = dye(TILE, .83 + hash2(i, 104) * .23);
    wet.box([a, HIGH - .018, -4.58], [b, HIGH + .012, 3.2], paint, { skip: 'xXyzZ' });
    for (const z of [-1.38, -.05]) s.box([a, HIGH + .012, z], [b, HIGH + .022, z + .04], i % 5 === 2 ? BRASS : IRON);
    if (i % 2 === 0) {
      s.box([a, HIGH + .012, -2.03], [a + 1.4, HIGH + .025, -1.88], i % 6 === 0 ? FLAME : JADE);
      s.box([a, HIGH + .012, .53], [a + 1.4, HIGH + .025, .68], JADE);
    }
  }
  f.rail([52.26, HIGH, -4.61], [94.04, HIGH, -4.61]);
  f.rail([52.26, HIGH, 3.2], [69.4, HIGH, 3.2]);
  f.rail([72, HIGH, 3.2], [95.84, HIGH, 3.2]);
  f.rail([72, HIGH, 3.2], [72, HIGH, 3.72]);
  // The two rims meet the new angle at different x. Stop before the umbrella landing.
  const n = bend(18.68, -3.9), e = bend(17.74, 3.9);
  f.rail([94.04, HIGH, -4.61], [n.x, HIGH, n.z]);
  f.rail([95.84, HIGH, 3.2], [e.x, HIGH, e.z]);
}

export const shapes: Shapes = ({ phone }) => {
  const f = new Frame(phone);
  deck(f);
  gangway(f);
  catchWalk(f);
  drying(f, WEB);
  scullery(f);
  pavilion(f);
  east(f);
  line(f);
  return {
    look: { shapes: { 'meal-rail': f.s }, wet: f.wet },
    prints: [], lamps: f.s.lamps, solids: f.shade, ground: { solids: f.bodies },
  };
};
