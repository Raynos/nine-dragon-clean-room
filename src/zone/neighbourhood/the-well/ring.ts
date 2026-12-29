// A hand can reach the work from the public side of the iron. All posts
// and counterweights are carried on the rail or cantilevered over the drop.
import { brass, chalk, ink, linen, metal, paper, red, slate, teak, tile } from '../../../districts/bell-school/ink';
import { BRASS, can, plain, turned } from '../../../look/things/make';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { eventKey } from '../../public/sites';
import type { Scenery } from '../scenery';
import { LOAD, TILE, WINDOW } from './orders';
import { wheel } from './school';
import { point } from './workers';

const district = 'the-well', cord = plain([.757, .043, .017]), china = plain([.808, .88, .762], { wet: .53 });
const wet = plain([.251, .468, .607], { wet: .96 }), flame = plain([.84, .416, .096], { glow: 1.33 });

function lashing(s: Shape, x: number, y: number, z: number, r: number, paint = cord): void {
  for (const side of [-1, 1]) s.tube([
    [x, y, z], [x + side * r, y + r * .52, z], [x + side * r, y - r * .16, z],
    [x, y + .008, z + .022], [x + side * .55 * r, y - r, z + .013],
  ], .016, paint, 6);
}

function parcel(s: Shape, x: number, y: number, z: number, bow: boolean): void {
  turned(s, [x, y, z], [[.172, 0], [.204, .194], [.218, .2], [.218, .249], [.193, .271], [0, .275]], teak, 12);
  for (const q of [.034, .185]) can(s, [x, y + q, z], .208, .016, brass, 12);
  for (const a of [0, 90]) s.at([x, y, z], a, () => {
    s.tube([[-.213, .012, 0], [-.221, .236, 0], [-.177, .285, 0], [0, .285, 0],
      [.177, .285, 0], [.221, .236, 0], [.213, .012, 0]], .013, bow ? cord : ink, 5);
  });
  if (bow) lashing(s, x, y + .313, z + .051, .084);
  else s.box([x - .039, y + .288, z - .042], [x + .038, y + .337, z + .039], slate);
}

/** A small sash and a deep shadow inside the fence. Its lintel carries the numbered ties. */
function hatch(s: Shape, open: boolean, colour: Paint): void {
  for (const x of [-.646, .646]) {
    s.box([x - .041, .036, -.22], [x + .041, 2.272, -.134], metal);
    s.tube([[x, .364, .084], [x, .728, -.176], [x, .886, -.636]], .039, brass, 6);
  }
  s.box([-.741, .822, -.766], [.741, .89, .033], teak, { bevel: .014 });
  s.box([-.702, 2.196, -.677], [.702, 2.26, .178], ink);
  for (const side of [-1, 1]) {
    const a = side * (open ? .509 : .324), half = open ? .126 : .299;
    s.box([a - half, .915, -.216], [a + half, 2.18, -.144], colour);
    for (let i = 0; i < 7; i++) {
      const y = 1.365 + .096 * i;
      s.box([a - half + .021, y, -.143], [a + half - .021, y + .035, -.116], teak);
    }
    s.box([a - .023, 1.08, -.149], [a + .024, 1.246, -.083], BRASS);
  }
}

function address(street: Scenery): void {
  const returned = () => ['pull', 'tie'].includes(street.life.read(WINDOW)?.step ?? '');
  for (const level of [211, 196]) {
    const old = level === 211, at = point(68, 33.46, level);
    street.add(district, at, s => {
      hatch(s, !old, old ? slate : ink);
      s.tube([[-.78, 1.92, .073], [-.206, 1.773, .093], [.29, 1.746, .11], [.848, 1.955, .04]], .013, brass, 5);
      if (old) {
        lashing(s, .025, 1.761, .113, .183);
        for (let i = 0; i < 6; i++) s.tube([[-.155 + i * .064, 1.004, -.111],
          [-.138 + i * .064, 1.164, -.111]], .012, chalk, 5);
      } else {
        for (const side of [-1, 1]) {
          const x = side * .309;
          for (let i = 0; i < 5; i++) {
            const a = x + (i - 2) * .068, b = .139 + (i % 2) * .017;
            s.box([a - .038, 1.205, b], [a + .035, 1.835, b + .023], side > 0 ? paper : tile);
            s.box([a - .038, 1.241, b + .023], [a + .035, 1.259, b + .026], red);
          }
        }
        lashing(s, .483, .97, .012, .097);
      }
    }, { face: 68 });
    street.add(district, { ...at, y: at.y + .913 }, s => parcel(s, .149, 0, -.322, true),
      { face: 68, change: () => old ? street.life.read(WINDOW)?.step === 'old' : returned() });
  }
  const low = point(114, 33.51);
  street.add(district, low, s => {
    s.box([-.128, .17, -.193], [.128, 2.62, -.061], ink);
    for (const x of [-.322, .322]) {
      s.tube([[x, .593, .033], [x, 2.45, .033], [x, 2.59, -.142]], .012, cord, 6);
      can(s, [x, 1.845, .033], .049, .14, BRASS, 7);
      s.tube([[0, 1.31, -.094], [x, 1.31, -.094], [x, 1.31, .018]], .038, brass, 6);
    }
    s.tube([[-.41, 2.434, -.113], [.41, 2.434, -.113]], .064, teak, 6);
  }, { face: 114 });
  const turns = () => street.life.read(WINDOW)?.step === 'tie' || street.life.read(WINDOW)?.result
    ? 2 : street.life.read(WINDOW)?.step === 'pull' ? street.hand(WINDOW)?.value ?? 0 : 0;
  street.add(district, { ...low, y: low.y + 1.31 }, s => wheel(s, .293, BRASS),
    { face: 114, change(g) { g.rotation.z = turns() * Math.PI / 2; } }).name = 'bell tension';
  street.add(district, low, s => {
    for (const x of [-.322, .322]) can(s, [x, 0, .033], .057, .098, BRASS, 7);
  }, { face: 114, change(g) { g.position.y = low.y + 1.116 + .315 * turns(); } });
}

function wax(s: Shape, x: number, y: number, z: number, size: number, hot: boolean): void {
  can(s, [x, y, z], .049, size, china, 8);
  s.tube([[x, y + size - .013, z], [x + .008, y + size + .044, z]], .006, ink, 5);
  if (hot) turned(s, [x, y + size, z], [[.007, .026], [.022, .047], [0, .11]], flame, 6);
}
function candles(street: Scenery): void {
  const stand = point(-21, 33.51);
  street.add(district, stand, s => {
    hatch(s, true, brass);
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * .126;
      can(s, [x, .89, -.184], .062, .103, metal, 9);
      wax(s, x, .986, -.184, .17 + .069 * ((i * 4) % 5), i % 3 === 1);
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 3) * .156, y = .836 - .118 * ((i * 7) % 3);
      s.tube([[x, .897, -.145], [x + .058, .901, .043], [x + .058, y, .054],
        [x + .038, y - .036, .037], [x + .052, y - .06, .011]], .015, china, 5);
    }
    // The leftover moulds form the two clues for the next delivery.
    s.tube([[-.435, 1.927, .021], [-.526, 1.887, .037], [-.572, 1.78, .041],
      [-.534, 1.709, .048], [-.431, 1.673, .041]], .024, china, 6);
    s.tube([[.421, 1.927, .031], [.581, 1.927, .031], [.581, 1.697, .031], [.421, 1.697, .031],
      [.421, 1.927, .031]], .016, china, 6);
  }, { face: -21 });
  const dam = point(-9, 33.52);
  const dry = () => street.life.read(TILE)?.step === 'reset' || !!street.life.read(TILE)?.result;
  street.add(district, dam, s => {
    s.box([-.731, 2.112, -.495], [.595, 2.645, -.051], metal, { bevel: .044 });
    for (const x of [-.56, .408]) s.box([x - .034, 2.082, -.515], [x + .034, 2.659, -.021], ink);
    for (const [x, r, paint] of [[-.423, .093, brass], [.128, .039, slate]] as const) {
      s.tube([[x, 2.212, -.192], [x, 1.97, -.192], [x, 1.793, .063], [x, .86, .063], [x, .72, -.233]], r, paint, 9);
      for (const y of [1.361, 1.582]) can(s, [x, y, .063], r * 1.3, .059, brass, 9);
    }
    can(s, [.128, 1.286, .063], .06, .081, chalk, 9);
    s.tube([[-.033, 1.886, -.226], [.146, 1.684, -.006], [.274, 1.684, -.104]], .034, brass, 6);
    turned(s, [.312, .389, .196], [[.13, 0], [.204, .28], [.204, .292], [.182, .292], [.128, .024]], teak, 12);
    can(s, [.312, .613, .196], .178, .011, wet, 12);
    s.tube([[.312, .39, .211], [.312, .352, -.093], [.312, .841, -.234]], .022, metal, 6);
  }, { face: -9 });
  street.add(district, dam, s => {
    can(s, [.128, 1.237, .063], .08, .141, linen, 8);
    can(s, [.128, 1.29, .063], .084, .022, cord, 9);
  }, { face: -9, change: dry }).name = 'collar';
  street.add(district, dam, s => turned(s, [0, 0, 0], [[0, 0], [.024, .023], [0, .083]], wet, 7),
    { face: -9, change(g, t) {
      const n = (t * 1.07) % 1;
      g.position.x = dam.x + .148 + .075 * n;
      g.position.z = dam.z + .138 + .074 * n;
      g.position.y = dam.y + 1.278 - .644 * n * n;
      return !dry();
    } }).name = 'slow drip';
  const floor = point(-7, 36.45, 211);
  street.add(district, { ...floor, y: floor.y - .031 }, s => {
    s.box([-.231, 0, 0], [.231, .016, .417], red, { bevel: .004 });
    s.box([-.208, .016, .026], [.207, .018, .391], tile);
    s.tube([[.182, .021, .032], [.066, .021, .194], [.073, .021, .27], [-.055, .021, .391]], .006, ink, 4);
  }, { face: -7, change(g, t) {
    g.rotation.x = street.life.read(TILE)?.result ? 0 : -.027 * (1 + Math.cos(4 * t));
  } }).name = 'supper tile';
}

function meals(street: Scenery): void {
  const taken = () => {
    const load = street.life.read(LOAD);
    return load && !load.result;
  };
  const changes = (name: 'one-tap' | 'blackout') => {
    const q = street.life.read(eventKey(name));
    return !!q && !q.result;
  };
  const rack = point(87, 33.54, 211);
  street.add(district, rack, s => {
    hatch(s, true, red);
    for (const x of [-.38, .38]) {
      s.box([x - .023, 1.948, -.157], [x + .023, 2.234, -.117], ink);
      s.tube([[x, 1.982, -.137], [x, 1.878, -.137], [x, 1.91, -.049]], .016, BRASS, 6);
    }
    for (const x of [-.29, .29]) s.tube([[x, .829, -.288], [x, .669, -.201]], .012, brass, 5);
    lashing(s, .29, .669, -.201, .093);
  }, { face: 87 });
  street.add(district, rack, s => {
    parcel(s, -.29, .896, -.284, false); parcel(s, .29, .896, -.284, true);
  }, { face: 87, change: () => !taken() }).name = 'two loads';
  const bucket = (s: Shape) => {
    for (const x of [-.175, .175]) {
      turned(s, [x, 0, 0], [[.111, 0], [.145, .294], [.149, .306], [.127, .301], [.106, .014]], metal, 9);
      s.tube([[x - .14, .254, 0], [x - .114, .413, 0], [x + .114, .413, 0], [x + .14, .254, 0]], .01, ink, 6);
    }
  };
  // A new load goes onto the corner shelf while the water queue is out.
  for (const waiting of [false, true]) {
    const angle = waiting ? 84.3 : 87;
    street.add(district, point(angle, 33.13, 212.24), s => {
      s.box([-.386, -.037, -.283], [.386, 0, .176], metal);
      for (const x of [-.346, .346]) s.tube([[x, 0, .123], [x, -.278, .064], [x, -.52, .064]], .024, ink, 6);
      bucket(s);
    }, { face: angle, change: () => waiting === changes('one-tap') }).name = waiting ? 'carried water' : 'water by the bags';
  }
  for (const cut of [true, false]) {
    const angle = cut ? 98.1 : 91.6;
    street.add(district, point(angle, 33.18, 211), s => {
      for (const x of [-.182, .182]) {
        s.box([x - .038, .06, -.053], [x + .038, 1.19, .043], teak);
        s.tube([[x, .081, -.062], [x, .081, .106]], .092, ink, 7, true);
      }
      for (let n = 0; n < 5; n++) {
        const y = .174 + .198 * n;
        s.box([-.205, y, -.037], [.21, y + .045, .05], n === 4 ? red : teak);
      }
    }, { face: angle, change: () => changes('blackout') === cut });
  }
  const hot = point(-67, 33.46);
  street.add(district, hot, s => {
    hatch(s, true, metal);
    turned(s, [0, .891, -.248], [[.121, 0], [.195, .073], [.19, .234], [.152, .288], [.067, .312], [0, .328]], brass);
    s.tube([[-.164, 1.024, -.231], [-.25, 1.103, -.22], [-.308, 1.213, -.24]], .036, BRASS, 7);
    s.tube([[-.16, 1.107, -.255], [-.116, 1.335, -.255], [.116, 1.335, -.255], [.181, 1.109, -.255]], .017, ink, 5);
    for (let i = 0; i < 4; i++) s.box([[.271, .262][i % 2]!, .89 + .05 * i, -.34], [.566, .94 + .05 * i, -.069], i === 2 ? tile : paper, { bevel: .017 });
  }, { face: -67 });
  street.add(district, point(-92, 33.55), s => {
    hatch(s, true, tile);
    s.tube([[.432, 2.24, .055], [.432, 1.846, .055]], .018, cord, 5);
    turned(s, [.432, 1.699, .092], [[.167, 0], [.124, .026], [.113, .105], [.086, .165], [0, .187]], slate, 9);
    s.box([.375, 1.731, .19], [.487, 1.756, .206], linen);
  }, { face: -92 });
  street.add(district, point(-92, 33.28), s => parcel(s, -.239, .893, .024, false),
    { face: -92, change: () => !!street.life.read(LOAD)?.result && street.life.read(LOAD)?.choice !== 'cast' });
}

export function ring(street: Scenery): void {
  address(street);
  candles(street);
  meals(street);
}
