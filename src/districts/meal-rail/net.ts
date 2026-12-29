// A laundry web on the back of the truss. Its repair seam leads to the low end of the
// two flights. The landing at the top is shared with the return wheel and the sling.
import type { Soft } from '../../move/catches';
import type { Shape, V3 } from '../../look/parts/shape';
import { BRASS, plain } from '../../look/things/make';
import { BLUE, FLAME, type Frame, IRON, JADE, MILK, PLANK, WOOD } from './kit';
import { HIGH, STAIR } from './site';

const TURN = 61.3, TOP = 69.34, EDGE = 92.4, BACK = 14.34;
export const WEB = 202.9;
const HINGE = (HIGH + WEB) / 2;
export function web(): Soft {
  return {
    id: 'meal-rail laundry net', kind: 'net', x: (TOP + EDGE) / 2, y: WEB - .068, z: (STAIR.far + BACK) / 2,
    hx: (EDGE - TOP) / 2, hy: .068, hz: (BACK - STAIR.far) / 2,
  };
}

function flight(f: Frame, upper: boolean): void {
  const { s } = f, rise = (HIGH - WEB) / 40, depth = (TOP - TURN) / 20;
  const near = upper ? STAIR.near : STAIR.far, far = near + 2.1;
  const start = upper ? TURN : TOP, end = upper ? TOP : TURN;
  const y0 = upper ? HINGE : WEB, y1 = upper ? HIGH : HINGE;
  for (let i = 0; i < 20; i++) {
    const x = upper ? TURN + depth * i : TOP - depth * (i + 1), y = y0 + (i + 1) * rise;
    f.block([x, y - rise - .033, near], [x + depth, y, far], IRON, true, false, PLANK);
    const toe = upper ? x : x + depth - .052;
    s.box([toe, y + .001, near + .06], [toe + .052, y + .01, far - .06], i % 5 ? WOOD : BRASS);
    for (const z of [near, far]) {
      const height = !upper && z === far ? 3.11 : 1.1;
      f.body([x + depth / 2, y + height / 2, z], [depth, height, .097]);
      if (!(i % 3)) s.box([x + .16, y - .3, z - .035], [x + .23, y + 1.11, z + .035], JADE);
    }
  }
  for (const z of [near, far]) {
    for (const h of [-.22, .18, .52, 1.12]) {
      s.tube([[start, y0 + h, z], [end, y1 + h, z]], h < 0 ? .107 : h > 1 ? .05 : .029, h > 1 ? FLAME : IRON, 6, true);
    }
  }
}

const CORD = plain([.32, .196, .088], { wet: .46 });
const BIND = plain([.61, .335, .116], { wet: .28 });
function seam(s: Shape, z: number): void {
  for (let i = 0; i < 13; i++) {
    const x = TOP + 1.76 * i;
    s.box([x, WEB - .051, z], [x + 1.756, WEB + .004, z + .986], i === 4 || i === 11 ? FLAME : BLUE);
    s.tube([[x + .27, WEB + .02, z + .18], [x + .06, WEB + .02, z + .49], [x + .27, WEB + .02, z + .81]], .016, MILK, 4);
    for (const side of [0, 1]) s.tube([[x, WEB + .014, z + side], [x + 1.76, WEB + .014, z + side]], .018, BIND, 4);
  }
}

export function catchWalk(f: Frame): void {
  const { s } = f, { near, far } = STAIR, corner = 59.04;
  flight(f, true); flight(f, false);
  f.block([corner, HINGE - .26, near], [TURN, HINGE, far + 2.1], JADE, true, true, PLANK);
  // The drying grille and its low rail are a single piece all the way down the outer flight.
  f.rail([corner, HINGE, near], [corner, HINGE, far + 2.1], JADE, 3.12);
  f.rail([corner, HINGE, far + 2.1], [TURN, HINGE, far + 2.1], JADE, 3.12);
  f.rail([corner, HINGE, near], [TURN, HINGE, near]);
  for (const x of [59.23, 61.17]) {
    s.tube([[x, HINGE - .18, far + 2.1], [x, HINGE - 2.59, near - .58], [x, HIGH - .35, near - .58]], .05, IRON, 6);
    s.box([x - .083, HINGE - .35, 3.14], [x + .083, HINGE - .207, far + 2.22], JADE);
  }

  // Broad open squares toward the middle and two stitched runners where the feet go.
  for (const along of [true, false]) {
    const count = Math.ceil((along ? BACK - far : EDGE - TOP) / .27);
    for (let i = 0; i <= count; i++) {
      const at = (t: number): V3 => [TOP + (EDGE - TOP) * (along ? t : i / count),
        WEB - .015 - .053 * Math.sin(t * Math.PI) * Math.sin(i / count * Math.PI),
        far + (BACK - far) * (along ? i / count : t)];
      s.tube([at(0), at(.5), at(1)], i % 5 ? .013 : .023, i % 5 ? CORD : BIND, 3);
    }
  }
  seam(s, 6.38);
  for (const x of [71.6, 79.52, 87.44]) {
    s.box([x, WEB - .049, 7.39], [x + .88, WEB, BACK - .06], BLUE);
    for (let j = 0; j < 5; j++) s.box([x + .313, WEB + .006, 8 + j * 1.42], [x + .58, WEB + .012, 8.09 + j * 1.42], BIND);
  }
  f.rail([TOP, WEB, far], [EDGE, WEB, far]);
  f.rail([TOP, WEB, BACK], [EDGE, WEB, BACK]);
  f.rail([TOP, WEB, far + 2.1], [TOP, WEB, BACK]);
  f.rail([EDGE, WEB, far], [EDGE, WEB, BACK]);
  for (const x of [TOP, 75.1, 80.9, 86.65, EDGE]) {
    s.box([x - .068, WEB - .278, 3.16], [x + .068, WEB - .113, BACK + .24], JADE);
    s.tube([[x, WEB - .21, BACK], [x, WEB - .6, BACK + .059], [x, 199.9, 3.12], [x, 206.8, 3.12]], .053, IRON, 6, true);
    s.tube([[x, WEB - .21, far], [x, 206.81, 3.12]], .061, IRON, 6);
    s.box([x - .158, WEB - .267, BACK + .13], [x + .158, WEB - .045, BACK + .29], FLAME);
  }
}
