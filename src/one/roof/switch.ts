// The switch is still in use. Keep the track of the handle clear all the way down.
// The fuse links and their two bus bars are behind it, on the clock wall.
import type { Paint, Shape } from '../../look/parts/shape';
import type { ROOF } from './roof';

const metal = (r: number, g: number, b: number, l = .5): Paint =>
  ({ scan: 'plain', tint: [r, g, b], metal: l, wet: .39, grime: .37 });
const blue = metal(.075, .139, .152, .33), dark = metal(.036, .035, .04);
const edge = metal(.33, .222, .095, .7), bronze = metal(.59, .305, .087, .61);
const paint = metal(.285, .045, .022, .18), oxide = metal(.105, .021, .012, .25);
const porcelain: Paint = { scan: 'plain', tint: [.63, .62, .46], wet: .6, grime: .35 };
const slate: Paint = { scan: 'concrete-stained', tint: [.35, .43, .4], grime: .48, wet: .41 };
const stone: Paint = { ...slate, tint: [.63, .48, .31] };

function pivot(s: Shape, l: typeof ROOF.lever, angle: number): void {
  const { x, y, z } = l, reach = l.long - l.pin;
  s.at([x, 0, z], 0, () => {
    s.box([-.205, 0, -.27], [.19, .061, .27], dark, { bevel: .012 });
    s.box([-.18, .07, -.235], [.19, .128, .235], edge, { bevel: .008 });
    s.box([-.17, y - .19, -.25], [.185, y - .125, .25], blue, { bevel: .01 });
    s.tube([[0, y, -.24], [0, y, .24]], .049, edge, 16, true);
    for (const side of [-1, 1]) {
      const a = side * .134;
      s.box([-.124, y - .144, a - .04], [.151, y + .038, a + .04], blue, { bevel: .016 });
      s.tube([[0, y, a - .043], [0, y, a + .043]], .116, blue, 16, true);
      s.tube([[0, y, a + side * .042], [0, y, a + side * .066]], .082, bronze, 14, true);
      s.tube([[0, y, a + side * .066], [0, y, a + side * .105]], .061, dark, 6, true);
      s.tube([[0, y, a + side * .104], [0, y, a + side * .116]], .032, edge, 8, true);
      for (const h of [.2, y - .27]) s.tube([[-.16, h, a], [-.183, h, a]], .024, bronze, 6, true);
      s.tube([[.065, y - .08, a], [.13, y, a], [.13, 1.4, a], [.19, 1.47, a]], .019, dark, 7);
    }
    // Seat the toe against the plate. The handle is above the water at the stop.
    const toe = -Math.sin(angle) * reach;
    const level = y + Math.cos(angle) * reach - .032 * Math.sin(angle);
    s.box([toe - .095, 0, -.21], [toe + .104, level, .21], edge);
    for (const dz of [-.092, .092]) {
      s.box([toe - .037, 0, dz - .026], [toe + .05, level + .039, dz + .026], dark, { bevel: .007 });
      s.tube([[toe, level + .035, dz], [toe, level + .05, dz]], .018, bronze, 6, true);
    }
  });
}

/** In the local frame of the front, +z is out. No wire crosses the stroke or the sword hook. */
function fuses(s: Shape, u: number): void {
  s.box([u - .54, .42, 0], [u + .54, 2.3, .046], slate, { bevel: .013 });
  s.box([u - .48, 1.17, .043], [u + .48, 2.26, .081], blue, { bevel: .012 });
  for (const h of [1.32, 2.07]) {
    s.box([u - .4, h - .035, .081], [u + .39, h + .035, .115], edge);
    for (const off of [-.32, 0, .32]) {
      const x = u + off;
      s.tube([[x, h, .113], [x, h, .169]], .051, porcelain, 9, true);
      s.tube([[x, h, .166], [x, h, .184]], .031, bronze, 6, true);
    }
  }
  for (const off of [-.32, 0, .32]) {
    const x = u + off;
    s.tube([[x, 1.32, .145], [x, 2.07, .145]], .017, bronze, 7);
    s.tube([[x, 1.54, .145], [x, 1.86, .145]], .044, porcelain, 10, true);
    for (const h of [1.53, 1.85]) s.tube([[x, h, .145], [x, h + .04, .145]], .047, dark, 9, true);
    s.box([x - .056, 2.185, .08], [x + .056, 2.214, .086], off === 0 ? paint : porcelain);
  }
  for (const x of [u - .4, u - .28]) {
    s.tube([[x, 2.258, .054], [x, 2.52, .054], [x - .087, 2.61, .054], [-.16, 2.61, .054], [-.24, 2.68, .054], [-.24, 3, .054]], .017, dark, 7);
    s.box([x - .033, 2.31, .013], [x + .033, 2.354, .084], bronze);
  }
  for (const d of [0, .082]) s.tube([[u - .465, 2.23, .055], [u - .66 - d, 2.23, .055], [u - .745 - d, 2.13, .055], [u - .745 - d, .12, .055], [u - .86 - d, .052, .055], [u - .86 - d, .015, .055]], .022, edge, 8);
  for (const y of [.23, .98, 1.85]) s.box([u - .887, y, .005], [u - .687, y + .047, .086], blue);
}

function lantern(s: Shape, x: number, y: number, z: number): void {
  s.tube([[x, 3, z], [x, y + .13, z]], .032, dark, 8);
  s.tube([[x, y + .128, z], [x, y + .167, z]], .177, blue, 12, true);
  s.tube([[x, y - .142, z], [x, y - .117, z]], .144, edge, 12, true);
  for (const a of [-.1, .1]) for (const b of [-.1, .1]) s.tube([[x + a, y - .122, z + b], [x + a, y + .13, z + b]], .008, blue, 5);
}

export function switchHouse(s: Shape, roof: typeof ROOF, angle: number, lit: boolean): void {
  const { house: h, lever, mast } = roof;
  const { x0, x1, door } = h, d0 = door.z - door.hz, d1 = door.z + door.hz;
  pivot(s, lever, angle);
  s.at([x0, 0, 0], -90, () => {
    fuses(s, lever.z);
    for (const [a, b] of [[-h.hz, d0], [d1, h.hz]] as const) {
      s.box([a, .01, 0], [b, .225, .044], slate, { bevel: .009 });
      s.box([a, .226, 0], [b, .25, .05], edge);
    }
    for (const z of [d0 - .055, d1 + .055]) s.box([z - .054, .01, 0], [z + .054, door.high, .067], blue, { bevel: .01 });
    s.box([d0 - .14, door.high, 0], [d1 + .14, door.high + .082, .089], blue, { bevel: .008 });
    // The flip clock is mounted 40 mm clear of the wall.
    s.box([door.z - .48, 2.407, 0], [door.z + .48, 2.833, .032], dark, { bevel: .009 });
    for (const y of [2.42, 2.806]) s.box([door.z - .47, y, .029], [door.z + .47, y + .02, .056], bronze);
    s.box([-h.hz - .185, 2.934, .07], [h.hz + .185, 3.014, .267], blue, { bevel: .014 });
    for (const x of [-2.32, -1.96, -.21, .35, 1.9, 2.45]) s.box([x - .035, 2.889, 0], [x + .035, 2.973, .204], edge);
  });
  // A pressed steel door, opened against the front with its pull on the street side.
  s.at([x0 - .02, 0, d0], -76, () => {
    const w = door.hz * 2;
    for (const x of [-w + .061, -.061]) s.box([x - .052, .024, .027], [x + .052, door.high - .022, .06], oxide, { bevel: .006 });
    for (const y of [.05, .91, 2.043]) s.box([-w + .097, y, .029], [-.097, y + .096, .062], paint, { bevel: .008 });
    for (let i = 0; i < 8; i++) s.box([-w + .21, 1.29 + .064 * i, .03], [-.21, 1.326 + .064 * i, .067], oxide, { bevel: .006 });
    s.box([-w + .114, .74, .031], [-w + .245, 1.187, .058], blue);
    s.tube([[-w + .177, .796, .055], [-w + .177, .796, .125], [-w + .177, 1.129, .125], [-w + .177, 1.129, .055]], .023, bronze, 9);
    for (const y of [.28, 1.72]) s.tube([[0, y, .023], [0, y + .208, .023]], .042, edge, 9, true);
  });
  if (lit) {
    s.tube([[x0, 2.82, lever.z + .5], [x0 - .35, 2.82, lever.z + .5], [x0 - .35, 2.75, lever.z + .5]], .028, blue, 8);
    lantern(s, x0 - .35, 2.62, lever.z + .5);
    lantern(s, x0 + 1.1, 2.5, door.z);
  }
  // An intake above the interior fuse bank, and the rain chain from the eave.
  s.box([x0 + .58, 1.3, h.hz], [x1 - .4, 2.5, h.hz + .052], blue, { bevel: .016 });
  for (let i = 0; i < 10; i++) {
    const y = 1.375 + .106 * i;
    s.box([x0 + .63, y, h.hz + .045], [x1 - .45, y + .043, h.hz + .113], i === 1 ? edge : slate, { bevel: .009 });
  }
  s.tube([[x0 + .22, 3, h.hz + .112], [x0 + .22, .23, h.hz + .112], [x0 + .22, .09, h.hz + .29]], .063, edge, 9);
  for (const y of [.32, 1.47, 2.65]) s.box([x0 + .134, y, h.hz], [x0 + .306, y + .053, h.hz + .19], blue);
  // Keep the paper and the pen in front. The rails and unused strip lie behind the paper.
  const back = x1 - .18;
  s.box([back - .017, .95, door.z - .757], [back, 2.068, door.z + .757], blue);
  for (const z of [door.z - .702, door.z + .702]) s.tube([[back - .046, .99, z], [back - .046, 2.032, z]], .032, edge, 9);
  for (const y of [.987, 2.023]) s.tube([[back - .052, y, door.z - .734], [back - .052, y, door.z + .734]], .048, stone, 12, true);
  s.box([back - .135, .859, door.z - .78], [back, .896, door.z + .78], edge, { bevel: .01 });
  s.at([back, 0, 1.08], -90, () => fuses(s, 0));
  for (const x of [x0 + .41, x0 + 1.04, x0 + 1.67, x0 + 2.3]) {
    s.box([x, .03, -h.hz + .18], [x + .036, 2.81, -h.hz + .201], edge);
    s.box([x, 2.8, -h.hz + .18], [x + .043, 2.832, h.hz - .18], edge);
  }
  s.at([mast.x, .3, mast.z], 0, () => {
    s.box([-.29, 0, -.29], [.29, .048, .29], blue, { bevel: .008 });
    for (const x of [-.229, .229]) for (const z of [-.229, .229]) s.tube([[x, .046, z], [x, .096, z]], .041, bronze, 6, true);
    s.tube([[0, .045, 0], [0, .32, 0]], .122, edge, 12, true);
    for (const y of [.29, .35, 1.62, 3.24]) s.tube([[0, y, 0], [0, y + .055, 0]], y < .4 ? .144 : .088, blue, 12, true);
  });
}
