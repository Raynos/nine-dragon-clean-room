// Wind comes in through the five feathered shutters above the guarded stove. The west opening
// looks up the last part of the outside stair, the east one straight down the worn boards.
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, BRASS, can, dye, hung, turned } from '../../look/things/make';
import type { Frame } from '../meal-rail/kit';
import { COPPER, OXIDE, PAPER, PLANK, POST, ROPE, SOOT, STEEL, TEAL, TILE, TIN, WALL, ZINC, lamp } from './materials';
import { DOOR, LOUVRES, ROOF, SHOP } from './site';
import { cup } from './landing';

const { west, east, north, south, height } = SHOP;
const y = ROOF;
const { sill, pitch, count, half, z } = LOUVRES;

/** The east leaf slides into a pinned-open pocket. The west is an open passage by the vent. */
function door(f: Frame, x: number, side: 1 | -1): void {
  const { s } = f, from = x - .07, to = x + .07;
  f.block([from, y + DOOR.head, DOOR.north], [to, y + height, DOOR.south], POST, false, true);
  f.block([from, y, DOOR.south], [to, y + height, south - .14], WALL, false, true);
  if (side === 1) {
    f.block([from, y, north + .14], [to, y + height, DOOR.north], TILE, false, true);
  } else {
    f.block([from, y, north + .14], [to, sill, DOOR.north], TILE, false, true, POST);
    f.block([from, sill + pitch * count, north + .14], [to, y + height, DOOR.north], TIN, false, true);
    for (const [lo, hi] of [[north + .14, z - half], [z + half, DOOR.north]] as const)
      f.block([from, sill, lo], [to, sill + pitch * count, hi], POST, false, true);
    // Pin bearings and the copper drawbar beside the aperture.
    for (let k = 0; k < count; k++) for (const end of [-1, 1]) {
      const h = sill + pitch * (k + .5);
      s.tube([[x, h, z + end * (half - .028)], [x, h, z + end * (half + .067)]], .034, BRASS, 7);
    }
    s.box([to, sill - .37, z + half + .028], [to + .036, sill + count * pitch, z + half + .071], COPPER);
  }
  s.at([x, y, DOOR.north], side * 90, () => {
    const span = DOOR.south - DOOR.north;
    for (const u of [0, -span * side]) {
      s.box([u - .046, .02, -.096], [u + .046, DOOR.head + .08, .11], OXIDE, { bevel: .012 });
      s.box([u - .073, .018, -.121], [u + .073, .191, .121], STEEL);
    }
    hung(s, side > 0 ? [-span, 0] : [0, span], DOOR.head + .199, .171, .25, OXIDE, { folds: 7 });
    s.tube([[0, 2.495, .087], [0, 2.495, .25], [-span * side, 2.495, .25], [-span * side, 2.495, .087]], .022, STEEL, 6);
    if (side < 0) return;
    const b = 1.67;
    s.box([-span - .15, 2.265, .073], [b + .15, 2.337, .163], STEEL);
    s.box([-.022, .08, .088], [b + .022, 2.231, .15], TIN, { bevel: .015 });
    for (let k = 0; k < 8; k++) {
      const mid = (k + .5) * b / 8;
      s.box([mid - .098, .16, .145], [mid + .098, 2.114, .17], dye(k === 1 ? ZINC : TIN, .84 + k * .029), { bevel: .009 });
    }
    for (const h of [.178, 1.409, 2.103]) s.box([0, h, .169], [b, h + .069, .194], POST);
    for (const u of [.21, 1.36]) {
      s.box([u - .04, 2.12, .165], [u + .04, 2.343, .205], STEEL);
      s.tube([[u, 2.279, .133], [u, 2.279, .21]], .069, BRASS, 9, true);
    }
    const handle = .21;
    s.tube([[handle, .93, .169], [handle, .93, .293], [handle, 1.26, .293], [handle, 1.26, .169]], .027, BRASS, 7);
    s.tube([[0, .73, .104], [.39, .73, .23]], .037, OXIDE, 7, true);
    s.box([.86, .53, .172], [1.265, 1.351, .204], STEEL);
    s.board({ id: 'oil', at: [.88, .54, .206], wide: .366, tall: .79, glow: 0 });
  });
}

/** The mark on the old mat is where the keeper first set down a hot lamp. */
function workshop(f: Frame): void {
  const { s } = f;
  // Slats between the hard tile kerb and a smoked work surface.
  f.block([-196.47, y, -130.21], [-194.19, y + .82, -129.53], POST, false, false, PLANK);
  for (let j = 0; j < 9; j++) {
    const x = -196.459 + .25 * j;
    s.box([x, y + .061, -129.535], [x + .234, y + .742, -129.499], j === 2 ? TIN : OXIDE);
  }
  s.box([-196.52, y + .819, -130.2], [-194.14, y + .867, -129.454], PLANK, { bevel: .017 });
  // Trade card, chalk stick and the cup with a tide mark.
  s.box([-195.22, y + .867, -129.85], [-194.8, y + .879, -129.513], PAPER);
  for (let i = 0; i < 5; i++) s.box([-195.18, y + .879, -129.81 + .052 * i], [-195.127 + .048 * (i % 4), y + .882, -129.794 + .052 * i], SOOT);
  s.tube([[-194.79, y + .884, -129.55], [-194.702, y + .884, -129.704]], .017, PAPER, 6, true);
  cup(s, -194.5, y + .867, -129.825);
  // Oil flask and the flared mouth of the air whistle. Its working lever is on the vent.
  can(s, [-196.16, y + .867, -129.909], .169, .31, TIN, 9, BRASS);
  can(s, [-196.123, y + 1.166, -129.909], .075, .057, OXIDE, 8);
  s.tube([[-196.18, y + 1.097, -129.821], [-196.34, y + 1.25, -129.63], [-196.43, y + 1.288, -129.641]], .026, BRASS, 7);
  s.tube([[-197.56, y + .73, -129.97], [-197.56, y + 1.31, -129.97], [-196.866, y + 1.31, -129.97], [-196.866, y + 1.615, -129.97]], .055, COPPER, 8);
  turned(s, [-196.866, y + 1.55, -129.97], [[.073, 0], [.091, .164], [.179, .315], [.179, .34], [.149, .34], [.079, .203]], BRASS, 12);
  // Boiler hood, gauntlets drying in pairs and its fixed guard.
  f.block([west + .14, y, z - half], [west + .414, y + .823, z + half], STEEL);
  for (let k = 0; k < 8; k++) {
    const a = z - .581 + k * .161;
    s.box([west + .413, y + .12, a], [west + .461, y + .66, a + .047], TIN);
  }
  for (const h of [.109, .689, .918])
    s.tube([[west + .14, y + h, z - .676], [west + .499, y + h, z - .676], [west + .499, y + h, z + .676], [west + .14, y + h, z + .676]], .028, BRASS, 7);
  // The whistle lifts one, two or three plungers through the guide beside the gloves.
  s.box([west + .29, y + .82, z + .064], [west + .48, y + 1.055, z + .54], TIN);
  for (let i = 0; i < 3; i++) can(s, [west + .385, y + 1.05, z + .15 + i * .15], .053, .019, STEEL, 7);
  for (const hand of [-1, 1]) {
    const a = z - .25 + .093 * hand;
    s.box([west + .44, y + .751, a - .072], [west + .51, y + .934, a + .072], OXIDE, { bevel: .019 });
    s.box([west + .472, y + .688, a - .068], [west + .557, y + .838, a + .068], ROPE, { bevel: .021 });
    for (let n = 0; n < 4; n++) s.box([west + .509, y + .617 + n % 3 * .01, a - .06 + n * .03], [west + .552, y + .709, a - .036 + n * .03], ROPE);
    ball(s, [west + .529, y + .789, a - .075 * hand], .04, ROPE, 7, 1.52);
  }
  s.box([-197.24, y + .014, -129.96], [-196.29, y + .037, -128.56], ROPE, { skip: 'y' });
  for (let k = 0; k < 7; ++k) {
    const x = -197.19 + k * .131;
    s.box([x, y + .036, -129.947], [x + .039, y + .04, -128.58], k % 3 === 0 ? TEAL : POST, { skip: 'y' });
  }
  for (const r of [.183, .158, .113]) {
    const ring = Array.from({ length: 17 }, (_, i): V3 => [-196.739 + Math.cos(i * Math.PI / 8) * r, y + .046, -129.52 + Math.sin(i * Math.PI / 8) * r]);
    s.tube(ring, .012, SOOT, 4);
  }
}

export function service(f: Frame): void {
  const { s, wet } = f;
  f.block([west, y, north], [east, y + height, north + .14], WALL, false, true);
  // A deep window through to the low light. There is no luminous wall behind it.
  f.block([west, y, south - .14], [east, y + .997, south], TILE, false, true, PLANK);
  f.block([west, y + 2.18, south - .14], [east, y + height, south], WALL, false, true);
  for (let i = 0; i < 5; i++) {
    const mid = west + .23 + i * (east - west - .46) / 4;
    f.block([mid - .057, y + .993, south - .159], [mid + .057, y + 2.18, south + .019], POST);
  }
  door(f, east - .07, 1);
  door(f, west + .07, -1);
  // The four eaves are a hand beyond the walls. A runner can land on the tin.
  f.block([west - .217, y + height, north - .217], [east + .35, y + height + .098, south + .233], TIN, true, true);
  for (let i = 0; i < 24; i++) {
    const lo = north - .218 + i * .209;
    wet.box([west - .212, y + height + .091, lo], [east + .344, y + height + .121, lo + .03], i === 7 || i === 9 ? ZINC : TIN, { skip: 'y' });
  }
  const h = y + height;
  for (const x of [west - .13, east + .143]) {
    s.box([x - .079, h - .127, north - .12], [x + .079, h, south + .154], POST);
    s.tube([[x, h, (north + south) / 2], [x, h - .28, (north + south) / 2]], .022, STEEL, 5);
    lamp(s, [x, h - .319, (north + south) / 2]);
  }
  // Rain leaves the high corner through a jointed downpipe and drains on the parapet side.
  s.tube([[west - .215, h + .095, south + .192], [east + .296, h + .028, south + .192], [east + .296, h - .226, south + .192],
    [east + .166, h - .34, south + .095], [east + .166, y + .177, south + .095], [east + .166, y + .14, south + .234]], .062, TIN, 8);
  for (const dy of [.45, 1.76]) s.tube([[east, y + dy, south], [east + .174, y + dy, south + .142]], .036, COPPER, 6);
  // The chimney and the thin vane mast retain the little hut's silhouette.
  f.block([-196.55, h + .095, -127.18], [-195.88, h + .588, -126.63], ZINC);
  can(s, [-196.23, h + .584, -126.89], .165, .325, STEEL, 10);
  turned(s, [-196.23, h + .893, -126.89], [[.232, 0], [.184, .05], [0, .117]], OXIDE, 10);
  s.tube([[-196.37, h + .3, -127.01], [-196.37, h + 2.489, -127.01]], .028, STEEL, 7);
  s.tube([[-195.16, h, -129.47], [-195.16, h - .264, -129.47]], .028, COPPER, 6);
  lamp(s, [-195.16, h - .45, -129.47], true);
  workshop(f);
}
