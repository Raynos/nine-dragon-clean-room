// The intake on the south edge of the last roof. It stands in both
// accounts of that night. Keep the old footing for bodies and shadows.
import { block } from '../../kit/grey';
import type { Set4 } from '../../look/hall/build';
import type { Paint, Shape } from '../../look/parts/shape';

const iron = (r: number, g: number, b: number, metal = .42): Paint =>
  ({ scan: 'plain', tint: [r, g, b], metal, wet: .38, grime: .36 });
const throat = iron(.03, .034, .032, .12), rim = iron(.55, .30, .115, .62);
const enamel = iron(.092, .205, .185), blade = iron(.29, .395, .35, .32), bar = iron(.18, .21, .19);
const curb: Paint = { scan: 'concrete-stained', tint: [.7, .61, .5], grime: .65, wet: .55 };

/** Recess the mouth enough that the folded edge of each slat stands
 *  clear of the one below. The opening is dark even in the low sun. */
function intake(s: Shape): void {
  s.box([.46, .126, .46], [.562, .54, .562], enamel, { skip: 'yY' });
  for (let n = 0; n < 4; n++) {
    const y = .16 + .096 * n;
    s.quad([-.49, y, .554], [.49, y, .554], [.49, y + .064, .476], [-.49, y + .064, .476], blade);
    s.quad([-.49, y - .014, .554], [.49, y - .014, .554], [.49, y, .554], [-.49, y, .554], bar);
  }
  s.box([-.022, .128, .548], [.022, .54, .566], enamel, { skip: 'yYz' });
  for (const x of [-.515, .515]) {
    s.box([x - .026, .14, .562], [x + .026, .218, .574], rim, { skip: 'z' });
  }
}

function grate(s: Shape): void {
  // A raised collar keeps the water on the lid out of the grille.
  s.tube([[0, .596, 0], [0, .63, 0]], .447, rim, 24, true);
  s.tube([[0, .622, 0], [0, .638, 0]], .408, throat, 24, true);
  for (let n = 0; n < 7; n++) s.at([0, .642, 0], 360 * n / 7, () => {
    s.quad([-.038, 0, .068], [-.085, 0, .34], [.134, 0, .366], [.045, 0, .094], enamel);
  });
  s.tube([[0, .636, 0], [0, .65, 0]], .1, rim, 12, true);
  for (let n = -4; n <= 4; n++) {
    const z = n * .087, half = Math.sqrt(.428 ** 2 - z ** 2);
    s.box([-half, .65, z - .015], [half, .676, z + .015], bar, { skip: 'y' });
  }
  for (const side of [-1, 1]) {
    s.box([side * .18 - .018, .675, -.365], [side * .18 + .018, .692, .396], enamel, { skip: 'y' });
    s.box([side * .18 - .035, .62, -.39], [side * .18 + .035, .699, -.334], rim, { skip: 'y' });
    s.tube([[side * .18 - .068, .662, .402], [side * .18 + .068, .662, .402]], .038, rim, 8, true);
    s.box([side * .18 - .056, .604, .38], [side * .18 + .056, .655, .474], bar, { skip: 'y' });
  }
}

export function vent(set: Set4): void {
  const base = block(-4.2, -3, 0, .7, 5.6, 6.8), { x, y, z, hx, hy, hz } = base;
  set.solids.push(base);
  set.light.push({ x, y, z, hx, hy, hz });
  const s = set.shape;
  s.at([x, 0, z], 0, () => {
    s.box([-.59, 0, -.59], [.59, .1, .59], curb, { skip: 'y', bevel: .014 });
    s.box([-.575, .098, -.575], [.575, .132, .575], bar, { skip: 'y' });
    s.box([-.48, .13, -.48], [.48, .54, .48], throat, { skip: 'yY' });
    for (let turn = 0; turn < 360; turn += 90) s.at([0, 0, 0], turn, () => intake(s));
    s.box([-.58, .532, -.58], [.58, .551, .58], rim, { skip: 'Y' });
    s.box([-.6, .549, -.6], [.6, .604, .6], enamel, { bevel: .018 });
    grate(s);
  });
}
