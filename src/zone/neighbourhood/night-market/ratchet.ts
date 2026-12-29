// The foreman's small wheel controls a line on the north side of the large spindle.
// All angles are in the vertical x-y plane. The dry blade starts pointing down.
import { BEAM, GREAT } from '../../../districts/dyers-hall/plan';
import { BLUE, FLAME, IRON, JADE, MILK, WOOD } from '../../../districts/meal-rail/kit';
import { BRASS, plain } from '../../../look/things/make';
import type { Shape, V3 } from '../../../look/parts/shape';
import type { Scenery } from '../scenery';
import { FACES, stops } from './orders';

const hall = 'dyers-hall', at = { x: stops.button.x - .966, y: 221.73, z: 100.467 };
const cream = plain([.738, .453, .149], { wet: .03 });
const damp = plain([.036, .132, .177], { wet: .98 });
const lean = (x: number, y: number, z: number, a: number): V3 =>
  [Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y, z];

function blades(s: Shape): void {
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const spoke = (n: number, z: number, x = 0) => lean(x, -n, z, a);
    s.tube([spoke(0, 0), spoke(.43, 0)], .034, WOOD, 6);
    for (const k of [-.069, -.023, .023, .069]) {
      s.tube([spoke(.249, .029, k), spoke(.486, .029, k)], .026, i ? damp : cream, 5, true);
    }
    s.tube([spoke(.287, .056, -.097), spoke(.287, .056, .097)], .013, i ? JADE : MILK, 5);
    if (!i) s.tube([spoke(.41, .06, -.05), spoke(.367, .06), spoke(.41, .06, .05)], .015, MILK, 5);
  }
  const ring = (n: number): V3 => lean(.213, 0, -.019, n * Math.PI / 12);
  s.tube(Array.from({ length: 25 }, (_, i) => ring(i)), .026, BRASS, 6);
  s.tube([[0, 0, -.125], [0, 0, .096]], .097, IRON, 8, true);
  s.tube([[0, 0, .092], [0, 0, .115]], .048, BRASS, 6, true);
}

export function ratchet(street: Scenery): void {
  const fixed = () => {
    const q = street.life.read(FACES);
    return q?.step === 'step' || q?.choice === 'seen';
  };
  const options = { range: 25 };
  const air = BEAM - at.y, floor = 220.35 - at.y;
  street.add(hall, at, s => {
    s.box([-.08, floor - .068, -.128], [.08, air, -.073], JADE, { bevel: .012 });
    s.box([-.568, floor - .08, -.203], [.51, floor, .175], WOOD);
    for (const x of [-.114, .114]) {
      s.tube([[x, .054, -.147], [x, air - .12, -.147], [x, air - .12, 3.532]], .015, BRASS, 5);
    }
    s.tube([[0, air - .12, -.19], [0, air - .12, 3.532], [GREAT.x - at.x, air - .12, GREAT.z - at.z]], .039, IRON, 6);
    s.tube([[-.058, .723, -.14], [-.058, .723, .072], [0, .563, .072], [.058, .723, .072], [.058, .723, -.14]], .022, FLAME, 5);
    // Put the plank's shine on its actual top, with two dark heel marks and a clean footrest.
    for (let i = 0; i < 7; i++) {
      const x = -3.178 + i * .48;
      s.box([x, floor + .001, .179], [x + .393, floor + .005, 1.66], i ? damp : cream);
      for (const z of [.28, 1.525]) s.tube([[x + .197, floor, z], [x + .197, floor + .009, z]], .019, BRASS, 6);
    }
  }, options);
  street.add(hall, at, blades, { ...options, change(g, t) {
    const hand = street.hand(FACES);
    g.rotation.z = fixed() ? Math.PI : hand ? hand.value * Math.PI / 2 : t * 1.23;
  } }).name = 'foreman wheel';
  street.add(hall, { ...at, x: at.x - .479, y: at.y + .315 }, s => {
    s.tube([[0, 0, -.119], [0, 0, .112]], .044, BRASS, 6, true);
    s.tube([[-.112, -.182, .079], [0, 0, .079], [.376, .091, .079], [.383, .006, .079]], .029, IRON, 6);
    s.tube([[-.163, -.236, .081], [-.084, -.134, .081]], .045, FLAME, 7, true);
  }, { ...options, change(g) { g.rotation.z = fixed() ? -.075 : .58; } });
  street.add(hall, { x: -6.806, y: 222.72, z: 100.582 }, s => {
    for (let i = 0; i < 23; i++) {
      const x = -1.626 + i * .142, z = .011 * (i % 2);
      s.box([x, -1.25, z - .023], [x + .146, .007, z + .008], i % 6 === 1 ? JADE : BLUE);
      s.box([x, -1.205, z + .009], [x + .145, -1.189, z + .018], MILK);
    }
    s.tube([[-1.66, -1.26, .023], [1.66, -1.26, .023]], .023, WOOD, 5);
  }, { ...options, change(g, t) {
    g.scale.y = fixed() ? .053 : 1 + .019 * Math.sin(t * 4.92);
  } }).name = 'portrait curtain';
}
