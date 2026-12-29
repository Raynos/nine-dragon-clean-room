// The cases lie across the lips of the wash trough. The one with the leather
// foot also has a thumb-polished grip. The missing foot leaves a wet patch.
import type { Paint, Shape } from '../../../look/parts/shape';
import { BRASS, can, plain } from '../../../look/things/make';
import { TROUGHS, Y } from '../../../districts/under-market/where';
import { BLUE, MILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Scenery } from '../scenery';
import { CASE, stops } from './orders';

const strap = plain([.096, .044, .024], { wet: .41 });
const worn = plain([.59, .29, .087], { wet: .68 });
const oil = plain([.29, .254, .147], { wet: .81 });
const wet = plain([.032, .045, .057], { wet: 1 });
const [x, start, end] = TROUGHS[0]!;
export const ledge = { x, y: Y + .88, z: (start + end) / 2 };
const length = .325, base = .084;

function caseOf(s: Shape, broad: boolean, foot: boolean, lid: Paint): void {
  const height = .314, half = broad ? .246 : .172;
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    const leather = foot && dx === 1 && dz === 1;
    const u = dx * .237, v = dz * .155;
    can(s, [u, 0, v], leather ? .057 : .026, .057, leather ? strap : BRASS, leather ? 5 : 8);
    if (leather) s.tube([[u, .022, v], [u, .037, .225], [u, .108, .238]], .025, worn, 6);
  }
  s.box([-length, .052, -.222], [length, .255, .222], oil, { bevel: .018 });
  s.box([-length + .006, .255, -half], [length - .006, height, half], lid, { bevel: .016 });
  for (const dx of [-1, 1]) {
    const u = dx * .237;
    s.tube([[u, .084, -.219], [u, .246, -.232], [u, height + .009, -half], [u, height + .009, half],
      [u, .247, .232], [u, .079, .231]], .016, strap, 5);
    s.box([u - .033, .134, .238], [u + .033, .198, .249], BRASS);
    s.tube([[dx * .141, height, 0], [dx * .141, .431, 0]], .015, BRASS, 7);
  }
  s.tube([[-.158, .431, 0], [.158, .431, 0]], .027, strap, 8, true);
  if (!broad) {
    const side = foot ? 1 : -1;
    s.tube([[side * .045, .431, 0], [side * .121, .431, 0]], .029, worn, 7, true);
    s.tube([[side * .138, .432, .022], [side * .138, .432, .037]], .02, BRASS, 8, true);
  }
}

export function luggage(street: Scenery): void {
  const under = 'under-market';
  street.add(under, ledge, s => {
    // Strengthening battens are on the rims, clear of the suds in the centre.
    for (const d of [-.55, .55]) s.box([-1.28, 0, d - .041], [1.28, .043, d + .041], WOOD);
    for (let i = 0; i < 7; i++) {
      const a = -1.26 + .36 * i;
      s.box([a, .042, -.619], [a + .352, base, .619], WOOD, { bevel: .005 });
      for (const d of [-.55, .55]) can(s, [a + .18, base, d], .012, .006, BRASS, 5);
    }
    s.at([-.83, base, -.006], -5, () => caseOf(s, true, false, BLUE));
    s.at([.83, base, .016], 6, () => caseOf(s, false, false, oil));
    for (let i = 0; i < 3; i++) {
      const u = -.69 + .56 * i;
      s.tube([[u - .211, .156, -.39], [u + .226, .156, -.39]], .069, i === 1 ? oil : MILK, 8, true);
      s.tube([[u, .156, -.39], [u + .03, .156, -.39]], .073, strap, 8, true);
    }
    s.box([-.221, base, .282], [.185, base + .009, .503], MILK);
    for (let i = 0; i < 5; i++) s.box([-.211 + .08 * i, .092, .39], [-.161 + .08 * i, .095, .49], i === 2 ? BLUE : strap);
  }, { face: 90 });
  street.add(under, ledge, s => caseOf(s, false, true, BLUE),
    { face: 90, change(g) {
      const job = street.life.read(CASE);
      g.position.y = ledge.y + base;
      return !job?.result && job?.step !== 'home' && job?.step !== 'tie';
    } }).name = 'case with a leather foot';
  const p = stops.lamp;
  street.add('night-market', { ...p, y: 226.01 }, s => {
    // Hand-width streaks make a broken rectangle. One corner is smeared, not round.
    for (const a of [-1, 1]) {
      s.box([-.306, .001, a * .218 - .012], [.32, .004, a * .218 + .012], wet);
      s.box([a * .311 - .012, .001, -.214], [a * .311 + .012, .004, .213], wet);
      for (const b of [-1, 1]) {
        if (a === 1 && b === 1) s.tube([[.233, 0, .155], [.307, 0, .119], [.394, 0, .178]], .033, wet, 5);
        else can(s, [a * .237, 0, b * .155], .03, .006, wet, 8);
      }
    }
  }, { face: -13, range: 12, change: () => !street.life.read(CASE)?.result });
}
