// Eighteen Steps. The grade belongs to the street. The freight deck follows
// the middle of the same stair, splitting underneath the bridge house.
import { SQUARE_Y as F } from '../../ground/atlas';
import type { Build, P3 } from '../build';
import { awning, flats, line, pendant, pipes, shop, sign, stall, supper, tree, X, Z } from './streets';
import { trolleyPose } from './trolley';

export const TREAD_HALF = 1.78;
export const COLUMNS = [[-67.84, 74.69], [-67.84, 83.43], [-27.2, 78.867], [-27.2, 83.041],
  [6.359, 64.71], [6.359, 73.21], [42.116, 64.71], [42.116, 73.21]] as const;
export const TOWER = [[58.615, 66.638], [62.69, 66.638], [58.615, 71.374], [62.69, 71.374]] as const;
export const CONTROLS = [
  [-80, 0, 82.252], [-80, 0, 75.764], [56, -20, 73.344], [-48, -4.5, 74.734], [-16.758, -10, 72.485],
] as const;
export const PERCHES = [
  // x, z, length, depth, height above Square, faces south (+1) or north
  [-58.462, 75.352, 5.411, 2.421, 1.842, 1], [-41.723, 82.694, 5.5, 2.388, 0.119, -1],
  [14.14, 65.212, 6.341, 2.319, -8.84, 1], [34.65, 72.65, 6.057, 2.278, -12.651, -1],
] as const;
export function perchHold([x, z, w, depth, y, d]: (typeof PERCHES)[number]): P3 {
  return [x + w * 0.04, F + y + 0.182, z + (depth * 0.5 + 0.234) * d];
}

function track(b: Build) {
  // Cut only the visible stone into two wings. The uninterrupted ramp
  // colliders underneath still carry both the hero and the trolley.
  const n = b.parts.length;
  for (let i = 0; i < n; i++) {
    const p = b.parts[i];
    // At the top a mirror covers the wet paving. Split the visible slab
    // round the iron trough so the mirror cannot cover the brake rope.
    if (p.shade === 'floor' && p.x === -81 && p.z === 82.5 && p.hx === 15 && p.hz === 10.5) {
      p.ghost = true;
      const at = trolleyPose(-80, 'low'), y = p.y + p.hy, before = b.parts.length;
      b.plate('floor', [-96, -66], y, [72, 93], p.hy * 2,
        [[[-80, -66], [at.z - TREAD_HALF, at.z + TREAD_HALF]]]);
      for (let j = before; j < b.parts.length; j++) b.parts[j].soft = true;
      b.box('metal', [-80, -66], [y - p.hy * 2, y - 0.062], [at.z - TREAD_HALF, at.z + TREAD_HALF], { soft: true });
      continue;
    }
    if (!p.soft || p.shade !== 'floor' || p.hz !== 5 || p.hx > 0.5 ||
        !(p.z === 79 && p.x > -66 && p.x < -26 || p.z === 69 && p.x > 4 && p.x < 44)) continue;
    const a = trolleyPose(p.x - p.hx, 'low'), c = trolleyPose(p.x + p.hx, 'low');
    const l = p.z - p.hz, r = p.z + p.hz;
    const left = Math.min(a.z, c.z) - TREAD_HALF, right = Math.max(a.z, c.z) + TREAD_HALF;
    b.parts[i] = { ...p, z: (l + left) / 2, hz: (left - l) / 2 };
    b.parts.push({ ...p, z: (right + r) / 2, hz: (r - right) / 2 });
  }
  for (const [i, [x, y, z]] of CONTROLS.entries()) {
    const h = i > 2 ? 1.013 : 1.338;
    b.box('metal', [x - 0.32, x + 0.32], [F + y, F + y + h], [z - 0.272, z + 0.272], { ghost: true });
  }
  for (const [x, z] of COLUMNS) {
    const y = trolleyPose(x, 'low').y;
    b.box('red', [x - 0.274, x + 0.274], [y - 0.17, y + 5.728], [z - 0.267, z + 0.267], { ghost: true });
  }
  for (const [i, p] of PERCHES.entries()) {
    const [x, z, w, depth, y, d] = p, z0 = z - depth * .5, z1 = z + depth * .5;
    const left = x - w * .5, right = x + w * .5;
    b.box('wood', [left, right], [F + y - 0.28, F + y], [z0, z1]);
    const side = d > 0 ? z1 : z0, back = d > 0 ? z0 : z1;
    b.hook('trolley-landing-' + i, perchHold(p), [x, F + y, z]);
    b.rail([left, F + y, side], [x - 1.184, F + y, side], { shade: 'red' });
    b.rail([x + 1.184, F + y, side], [right, F + y, side], { shade: 'red' });
    for (const a of [left, right]) b.rail([a, F + y, back], [a, F + y, side], { shade: 'wood' });
  }
}

function head(b: Build) {
  const north = X(75.11, 1), south = X(89.928, -1);
  shop(b, north, -80.648, 0, 6.37, 'tea', 3.055);
  awning(b, north, -80.648, 3.63, 6.44, 0);
  shop(b, south, -92.121, 0, 6.604, 'laundry', 3.013);
  shop(b, south, -79.53, 0, 6.38, 'noodles', 3.021);
  for (const [x, n] of [[-92.121, 2], [-85.71, 0], [-79.53, 2]]) awning(b, south, x, 3.735, 6.216, n, 3.11);
  b.box('wood', [-88.29, -83.59], [F, F + 0.961], [87.13, 88.174], { ghost: true });
  flats(b, X(92.714, -1), [-95.93, -76.006], 3.818, ['wTBwB','XBwLC','wPCTB'], 816);
  flats(b, X(72.08, 1), [-83.9, -66.025], 4.188, ['BXwBw','BTwLC','PCwLB'], 817);
  pipes(b, X(72.099, 1), -77.291, -66.841, 0, 4.5);
  sign(b, south, -88.91, 2.583, 'tailor', 0.831, 0.443);
  sign(b, south, -78.48, 2.153, 'wonton', 2.531, 0.287);
  for (const x of [-93.97, -87.11, -84.67, -78.13]) pendant(b, [x, 2.817, 87.66], 'amber', 0.669, 22, 6);
  line(b, [-95.936, 4.67, 86.181], [-67.464, 4.67, 83.142], 9);
  line(b, [-91.296, 6.103, 72.478], [-76.943, 6.103, 91.86], 8);
  line(b, [-72.86, 6.38, 72.178], [-70.63, 6.38, 92.1], 1.438, false);
  tree(b, -70.719, 0, 89.773, 6.78);
  supper(b, -78.31, 0, 86.321, 0.55);
  // Bridge shops over the arch. Stay above the head of the bypass
  // leading to Bridge House, where the first rifleman waits.
  flats(b, Z(-68.51, -1), [72.312, 90.189], 5.776, ['BCwXB','CBTwP'], 818);
  line(b, [-69.154, 5.987, 72.6], [-69.154, 5.987, 89.269], 7);
}

export const TERRACES = [
    [0, 74.081, 1, [-63.811, -59.252, -54.693, -50.134, -45.575, -41.016, -37.41, -28.62]],
    [1, 83.917, -1, [-54.401, -49.842, -45.283, -40.724, -36.165, -31.606]],
    [2, 64.091, 1, [8.957, 13.516, 18.075, 22.634, 27.193, 31.752, 36.311, 40.87]],
    [3, 73.914, -1, [8.958, 13.517, 18.076, 29.302, 33.861, 38.42]],
  ] as const;

function flights(b: Build) {
  // Rolling shutters project into the view ahead of the retaining wall.
  for (const [, z, side, xs] of TERRACES) for (const x of xs) {
    const y = trolleyPose(x, 'low').y;
    b.screen([x - 2.09, x + 2.09], [y - .697, y + 3.13], [z, z + side * .37]);
  }
  for (const [i, [l, r, z]] of [[-66, -50, 74], [-50, -42, 74], [-42, -26, 74], [4, 20, 64], [20, 28, 64], [28, 44, 64]].entries()) {
    const y = trolleyPose(l, 'low').y - F;
    const row = r - l === 8 ? ['XB', 'wP', 'CB'] : ['PCLw', 'wCBw', 'BXTw'];
    flats(b, X(z + 0.1, 1), [l + 0.083, r - 0.073], y + 3.977, row, 853 + i);
    if (i > 2) flats(b, X(z + 9.878, -1), [l + 0.071, r - 0.081], y + 4.319, row, 883 + i);
    for (const x of [l + 1.894, r - 1.793]) {
      const h = trolleyPose(x, 'low').y - F;
      line(b, [x, h + 5.274, z + 0.231], [x, h + 5.274, z + 9.897], 4);
      if (i !== 2) pendant(b, [x, h + 3.647, z + 1.519], 'amber', 0.424, 14, 5);
    }
  }
  flats(b, X(87.96, -1), [-65.82, -24.21], 1.62, ['PXBwCTwBwXB','wBLPwwCwBPT'], 834);
  line(b, [-64.93, 2.267, 87.115], [-25.449, 2.267, 86.997], 14);
  for (const [x, z, n, id] of [[-61.71, 74.21, 0, 'barber'], [-46.119, 83.912, 3, 'herbalist'],
    [8.391, 73.93, 2, 'rice'], [23.83, 64.034, 1, 'herbalist'], [30.712, 73.945, 2, 'barber']] as const) {
    const y = trolleyPose(x, 'low').y - F, f = X(z, z < 65 || z === 74.21 ? 1 : -1);
    awning(b, f, x, y + 3.833, 5.367, n, 2.096);
    sign(b, f, x - 2.369, y + 2.684, id, 0.777, 0.331);
  }
  pipes(b, X(74.09, 1), -55.63, -50.219, -4.37, 4.81);
  pipes(b, X(64.09, 1), 28.24, 43.11, -18.838, 6.534);
}

function landing(b: Build) {
  const f = X(65.19, 1);
  shop(b, f, -22.48, -10, 6.631, 'tea', 3.091);
  awning(b, f, -22.48, -6.39, 6.482, 2, 1.923);
  sign(b, f, -20.04, -8.014, 'herbal', 2.82, 0.23);
  pipes(b, X(62.091, 1), -18.992, -10.291, -10, 4.666);
  flats(b, X(62.18, 1), [-25.774, -10.362], -5.869, ['CTBw'], 824);
  flats(b, X(77.94, -1), [-25.855, -14.266], -6.147, ['XCB'], 825);
  line(b, [-22.44, -4.162, 62.917], [-22.294, -4.162, 77.566], 5);
  line(b, [-19.74, -4.281, 77.316], [2.636, -4.281, 75.167], 7);
  // E-a is the walkable upper storey, reached from both Food Deck
  // and the bypass. Leave its east lip free for the umbrella jump.
  // A zinc market roof on the west wall. The short return bears on the
  // north jamb. Keep the courtyard tree and the east jump in the open.
  const top = F + 3.6;
  b.box('metal', [-24.14, -14.28], [top, top + .21], [61.96, 73.91]);
  b.box('slab', [-24.14, -23.84], [F + 2.83, top], [62, 73.91]);
  for (const z of [62.18, 65.95, 69.72, 73.5]) {
    b.box('red', [-24.08, -14.31], [top - .32, top + .02], [z - .11, z + .11], { soft:true, veil:true });
    b.beam('metal', [-24, F + 1.57, z], [-18.43, top - .19, z], .18, .24, { soft:true, veil:true });
    b.box('tube', [-20.8, -17.96], [top - .4, top - .31], [z - .05, z + .05], { soft:true });
  }
  b.box('red', [-14.49, -14.26], [top - .4, top + .11], [61.96, 73.91], { soft:true, veil:true });
  shop(b, X(82.896, -1), -11.368, -2, 7.43, 'tea', 3.041);
  awning(b, X(82.896, -1), -11.368, 1.547, 7.416, 1, 2.071);
  supper(b, -10.911, -2, 79.438, 0.548);
  tree(b, -19.698, -2, 77.99, 4.714);
  line(b, [-23.683, 2.341, 75.623], [-6.412, 2.341, 77.814], 6);
}

function foot(b: Build) {
  for (const [x, z] of TOWER) b.box('metal', [x - 0.157, x + 0.157], [F - 20, F - 14.113], [z - 0.152, z + 0.152], { ghost: true });
  b.drum('metal', 60.653, [F - 14.993, F - 10.846], 69.006, 3.281, { ghost: true });
  const south = X(74.882, -1);
  shop(b, south, 48.629, -20, 7.443, 'radio', 3.017);
  awning(b, south, 48.629, -16.494, 7.447, 0, 1.804);
  flats(b, X(77.962, -1), [44.072, 63.927], -16.093, ['PBLCX','wBTwC'], 889);
  line(b, [44.721, -15.726, 74.192], [62.884, -15.726, 74.717], 6);
  pipes(b, X(77.973, -1), 52.814, 57.118, -20, 4.08);
  for (const x of [54.425, 59.215]) pendant(b, [x, -16.424, 76.713], 'amber', 0.544, 21, 5);
}

// Yee's long paper bench faces the court. Its top is a real landing
// for the street cat. Leave the floor at the north end free to jump.
export const PAPER_BENCH = {x: 4.91, z: 94.63, y: -10, w: 1.27, d: 1.48, h: .87};

function court(b: Build) {
  const t = PAPER_BENCH;
  b.box('wood', [t.x-t.w/2, t.x+t.w/2], [F+t.y, F+t.y+t.h], [t.z-t.d/2, t.z+t.d/2], {ghost: true});
  // Herbalists' Court. The workshop where the family shelters is under
  // the north end of the east gallery. A street crosses to the drains.
  const low = F - 10, mid = F - 6;
  const deck = (x0: number, x1: number, z0: number, z1: number) =>
    b.box('wood', [x0, x1], [mid - .291, mid], [z0, z1]);
  deck(-21.862, 5.899, 88.11, 91.56);
  deck(-21.862, -19.16, 91.56, 110.716);
  deck(-19.16, -16.51, 108.31, 110.716);
  deck(2.381, 5.899, 91.56, 110.25);
  b.stair('z', 100.98, 108.31, low, mid, [-19.16, -16.51], { shade: 'wood', railShade: 'red' });
  const bars = (x: number, z: number, a: number, c: number) => b.rail([x, mid, z], [a, mid, c], { shade: 'red', high: .94 });
  bars(-19.18, 91.48, -19.18, 108.31); bars(-21.76, 110.65, -16.57, 110.65);
  bars(-19.18, 91.48, -11.72, 91.48); bars(-8.29, 91.48, 2.43, 91.48);
  bars(2.43, 91.48, 2.43, 110.15); bars(2.43, 110.15, 5.87, 110.15);
  b.hook('medicine-ring', [-10, mid + .224, 91.774], [-10, mid, 89.84]);
  for (const [x, z] of [[-19.62, 91.09], [-15.07, 91.09], [-5.3, 91.09], [-19.64, 96.19], [-20.842, 107.61],
    [3.145, 99.431], [3.145, 107.617]]) {
    b.drum('red', x, [low, mid], z, .177);
    b.drum('metal', x, [low, low + .519], z, .245);
  }
  for (const z of [92.791, 105.879]) {
    stall(b, Z(-21.84, 1), z, -10, 1, 5.347);
    // The camera backing up from the radio otherwise sits among the peel
    // and ginger. The trays and hanging herbs end before the stair stringer.
    b.box('wood',[-20.242,-19.237],[low+.965,low+2.889],[z-2.148,z+2.148],
      {soft:true,ghost:true,veil:true});
  }
  flats(b, X(88.138, 1), [-21.77, 5.811], -1.161, ['wBXwCLB','CCBPwTw'], 918);
  flats(b, Z(-21.839, 1), [91.811, 114.69], -.799, ['CBCTwB','LXTwCB'], 917);
  tree(b, -8.736, -10, 103.66, 8.84);
  for (const x of [-13.627, -3.782]) supper(b, x, -10, 104.37, .664);
  sign(b, Z(-21.8, 1), 97.349, -7.974, 'herbal', 2.74, .407);
  sign(b, X(88.41, 1), -4.39, -3.21, 'herbalist', 1.146, .443);
  for (const z of [92.473, 107.371]) line(b, [-21.598, -2.71, z], [5.641, -2.71, z], 9);
  for (const x of [-15.554, -1.579]) line(b, [x, 1.951, 88.361], [x, 1.951, 115.612], 9);
  for (const z of [83.627, 87.27]) pendant(b, [-10.681, -6.031, z], 'amber', .61, 15, 6);
  pipes(b, Z(-13.91, 1), 78.137, 87.691, -10, 4.159);
  // The goods yard, drains and tank works remain passable end to end.
  flats(b, X(95.944, -1), [14.15, 31.852], -10.287, ['BXTLC','PCCBw'], 932);
  stall(b, X(95.94, -1), 19.653, -14.5, 2, 6.014);
  pipes(b, Z(31.882, -1), 78.334, 95.693, -14.5, 5.866);
  line(b, [14.79, -9.621, 83.46], [31.48, -9.621, 83.46], 6);
  for (const x of [-58.661, -49.317]) pendant(b, [x, -1.393, 99.36], 'cool', .68, 22, 6);
  pipes(b, X(105.901, -1), -59.81, -44.271, -5, 4.535);
  pipes(b, X(90.074, 1), -59.45, -44.319, -5, 4.427);
  for (const z of [62.14, 77.881]) pipes(b, X(z, z < 70 ? 1 : -1), 68.161, 85.918, -20, 6.196);
  line(b, [68.33, -14.467, 74.267], [85.56, -14.467, 74.267], 6);
}

export function steps(b: Build) {
  track(b);
  head(b);
  flights(b);
  landing(b);
  foot(b);
  court(b);
}
