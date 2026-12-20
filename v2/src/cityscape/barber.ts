// The first landing is only 37 cm deep. Everything folds against the
// retaining wall, including the seat. The stair and grapple stay clear.
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { TERRACES } from '../places/stack/steps';
import { trolleyPose } from '../places/stack/trolley';
import { BOTH, CIRCLE, JADE, LINEN, STEEL, TIMBER } from './hoist';

const INK = 0x182729, WINE = 0x73201e, RED = 0xb43b27, TEAK = 0x50281d;
const BRASS = 0xb47c45, GOLD = 0xf1bf70;
const X = 1.575, Y = 1.384, Z = .2, HEIGHT = 1.299;
const [, wall,, shops] = TERRACES[0];
export const BARBER = { x: shops[0], z: wall };
export const POLE = {
  x: BARBER.x + X, y: trolleyPose(BARBER.x, 'low').y - SQUARE_Y + Y, z: wall + Z,
};

// Four continuous helical strips on a single rotating sleeve. Share the
// endpoints exactly so that no light leaks between the colours.
export function sleeve(g: Geo, phone: boolean) {
  for (const [i, pigment] of [LINEN, RED, LINEN, 0x23549d].entries()) {
    g.surf(S.emissive).hex(pigment).grid(phone ? 2 : 5, phone ? 20 : 36, (u, v, out) => {
      const a = CIRCLE * ((i + u) / 4 + 2 * v);
      out.set(.133 * Math.sin(a), (v - .5) * HEIGHT, .133 * Math.cos(a));
    }, .209, HEIGHT);
  }
  g.surf(S.concrete);
}

// Cast shears laid across the round enamel panel above the shelf.
function shears(g: Geo, phone: boolean) {
  const n = phone ? 20 : 36;
  g.at(-.044, 1.902, .092);
  g.hex(BRASS).cyl(.588, .588, .049, n, 0, 0, 0, 'z');
  g.hex(INK).cyl(.551, .551, .022, n, 0, 0, .046, 'z');
  for (const d of BOTH) {
    g.at(0, -.038, .092 + d * .013, 0, 0, d * .474);
    g.hex(LINEN).quad(V3(-.036, -.231, 0), V3(.038, -.231, 0), V3(.031, .452, 0), V3(.018, .503, 0));
    g.hex(GOLD).grid(phone ? 10 : 16, 5, (u, v, out) => {
      const a = u * CIRCLE, b = v * CIRCLE, r = .106 + .022 * Math.cos(b);
      out.set(r * Math.cos(a), r * Math.sin(a) - .318, .021 * Math.sin(b));
    });
    g.pop();
  }
  g.hex(BRASS).cyl(.047, .047, .028, 8, 0, -.038, .105, 'z');
  g.pop();
}

function chair(g: Geo, phone: boolean) {
  g.at(.946, .277, .082);
  // Rolled headrest, chrome arms and a red leather cushion folded up.
  g.hex(TEAK).box(.744, .239, .141, 0, .093, .074);
  g.hex(BRASS).cyl(.059, .059, .741, 8, -.37, .139, .168, 'x');
  g.hex(INK).box(.628, 1.052, .129, 0, .658, .059);
  g.hex(STEEL).box(.064, 1.472, .086, 0, .841, .107);
  g.hex(WINE).box(.559, .974, .145, 0, .671, .099);
  g.hex(RED).cyl(.099, .099, .424, 10, -.212, 1.557, .137, 'x');
  for (const d of BOTH) {
    g.hex(BRASS).box(.041, 1.05, .054, d * .267, .655, .162);
    g.hex(STEEL).tube([V3(d * .299, .291, .115), V3(d * .299, .749, .212),
      V3(d * .299, 1.033, .124)], .029, 5);
    g.hex(TEAK).box(.083, .313, .074, d * .299, .754, .207);
  }
  g.hex(RED).box(.46, .525, .098, 0, .441, .18);
  for (const x of [-.153, 0, .153]) g.hex(WINE).box(.017, .477, .022, x, .442, .223);
  if (!phone) for (const y of [.301, .842, 1.052]) for (const d of BOTH)
    g.hex(BRASS).cyl(.018, .018, .026, 6, d * .144, y, y > .7 ? .157 : .216, 'z');
  g.pop();
}

export function barber(g: Geo, phone: boolean) {
  g.hex(INK).box(3.975, 3.758, .078, 0, 1.189, .045);
  g.hex(WINE).box(3.619, 1.622, .141, 0, .137, .095);
  g.hex(TEAK).box(4.161, .294, .332, 0, 2.976, .19);
  g.hex(BRASS).box(4.141, .055, .356, 0, 2.858, .188);
  for (const d of BOTH) {
    g.hex(RED).post(.169, 3.54, .242, d * 1.887, -.583, .143);
    for (const h of [.841, 2.754]) g.hex(BRASS).box(.19, .144, .289, 1.887 * d, h, .158);
    g.hex(TEAK).box(.341, .201, .198, X, Y + d * .792, .116);
    g.hex(BRASS).cyl(.164, .164, .104, 12, X, Y + d * .69 - .052, Z);
  }
  g.surf(S.emissive).color(1.9, 1.286, .648).sphere(.134, X, Y + .877, Z, 9, 5).surf(S.concrete);
  shears(g, phone);
  chair(g, phone);
  // Pomades, a folded stack of towels, and two drying on the rail.
  g.hex(TEAK).box(2.271, .247, .237, -.644, .936, .161);
  g.hex(TIMBER).box(2.348, .065, .334, -.646, 1.091, .197);
  for (const y of [1.699, 2.247]) g.hex(BRASS).box(.887, .043, .265, -1.241, y, .195);
  if (phone) {
    g.hex(JADE).box(.683, .089, .181, -1.253, 2.314, .196);
    g.hex(LINEN).box(.614, .078, .203, -1.247, 2.396, .196);
  } else for (let i = 0; i < 4; i++) {
    const x = -1.556 + .206 * i;
    g.hex(i ? LINEN : JADE).cyl(.095, .095, .222, 8, x, 2.363, .114, 'z');
    g.hex(TEAK).cyl(.032, .032, .014, 6, x, 2.363, .334, 'z');
  }
  for (let i = 0; i < (phone ? 3 : 5); i++) {
    const x = -1.561 + i * (phone ? .264 : .157), h = [.187, .231, .163][i % 3];
    g.hex([JADE, BRASS, RED][i % 3]).cyl(.067, .054, h, 6, x, 1.722, .203);
    g.hex(LINEN).cyl(.067, .065, .061, 6, x, 1.771, .203, 'y', false);
    g.hex(GOLD).cyl(.031, .031, .059, 5, x, 1.722 + h, .203);
  }
  for (let i = 0; i < 4; i++) g.hex(i % 2 ? LINEN : 0x68918a).box(.621, .078, .224, -1.258, 1.167 + i * .082, .189);
  g.hex(BRASS).cyl(.024, .024, 1.084, 7, -.851, .913, .307, 'x');
  for (const d of BOTH) {
    const x = -.318 + d * .206;
    g.hex(STEEL).box(.046, .058, .094, -.318 + d * .487, .911, .284);
    g.surf(S.cloth).hex(LINEN).box(.349, .493, .056, x, .69, .303);
    g.hex(d < 0 ? JADE : RED).box(.352, .046, .061, x, .528, .303).surf(S.concrete);
  }
  g.hex(TEAK).box(3.51, .194, .268, 0, 2.675, .167);
  g.surf(S.emissive).color(2.67, 1.532, .677);
  for (let i = -5; i <= 5; i++) g.sphere(.059, .304 * i, 2.676, .296, phone ? 5 : 7, phone ? 3 : 4);
  g.surf(S.concrete);
}
