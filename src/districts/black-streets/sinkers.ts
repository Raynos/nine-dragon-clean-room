// The Sinker's House. At each sill the owner brought the door in from
// somewhere drier. Tidal floors below, weights and mending halfway up,
// boats' canvas drying above them. The two metre crown is only a vent.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { bay, groove, oil, sumpRows } from './sump';
import { WATER } from './where';

const p = (scan: string, tint: V3, wet = .42, grime = .68): Paint => ({ scan, tint, wet, grime });
const iron = p('metal-flaking', [.46, .51, .53], .82), red = p('metal-flaking', [1.78, .59, .27]);
const jade = p('metal-green', [.91, 1.33, 1.04], .69), cold = p('metal-green', [.55, .87, 1.38]);
const brass = p('plain', [.83, .49, .18], .72, .36), ivory = p('plain', [.82, .77, .59]);
const ash = p('wood-planks', [1.36, 1.1, .8]), teak = p('wood-dark', [1.18, .77, .48]);
const tile = p('tile-worn', [1.19, 1.31, 1.3], .87), stone = p('concrete-boards', [1, .95, .9], .84);
const tide = p('plaster-mossy', [.65, .82, .89], .96, 1), black = p('plain', [.012, .017, .024]);
const chalk = p('plaster-mossy', [1.48, 1.47, 1.38]), blue = p('plaster-teal', [1.2, 1.45, 1.57]);
const rose = p('plaster-pink', [1.5, 1.18, .93]), indigo = p('plain', [.063, .19, .36], .17);
const flax = p('plain', [.62, .43, .22], .23);

type Belonging = 'float' | 'bell' | 'can' | 'wick' | 'braid' | 'coat' | 'scale' | 'cord' | 'kite' | 'net' | 'towels' | 'mail';
type Leaf = 'crossed' | 'sliding' | 'vented' | 'bolted';
type Home = readonly [wall: Paint, door: Paint, leaf: Leaf, kept: Belonging];
export const households: readonly (readonly [Home, Home])[] = [
  [[blue, jade, 'bolted', 'float'], [chalk, teak, 'crossed', 'bell']],
  [[chalk, red, 'vented', 'can'], [blue, ash, 'sliding', 'wick']],
  [[rose, teak, 'sliding', 'braid'], [stone, cold, 'bolted', 'coat']],
  [[blue, jade, 'vented', 'scale'], [chalk, red, 'crossed', 'cord']],
  [[chalk, ash, 'crossed', 'kite'], [rose, cold, 'sliding', 'net']],
  [[stone, red, 'bolted', 'towels'], [blue, jade, 'sliding', 'mail']],
];
function plate(s: Shape, x: number, y: number, z: number, w: number, h: number, paint: Paint): void {
  const a = x - w / 2, b = x + w / 2;
  s.quad([a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], paint);
}
const strip = (s: Shape, a: V3, b: V3, paint: Paint) => s.box(a, b, paint, { skip: 'z' });
function slats(s: Shape, width: number, bottom: number, h: number, at: number, n: number, paint: Paint) {
  const dy = h / n, dx = width / 2;
  plate(s, 0, bottom, at, width, h, black);
  for (let i = 0; i < n; i++) {
    const y = bottom + i * dy;
    s.quad([-dx, y, at + .084], [dx, y, at + .084], [dx, y + dy * .7, at + .01], [-dx, y + dy * .7, at + .01], paint);
  }
  strip(s, [-dx - .04, bottom - .055, at - .01], [dx + .04, bottom, at + .112], iron);
}
function joinery(s: Shape, finish: Paint, leaf: Leaf, sign: number, phone: boolean) {
  // Every leaf has a full backing and a latch through the keeper.
  // There is no false opening or bright glass behind a private home.
  strip(s, [-.56, 0, .014], [.56, 2.2, .074], black);
  strip(s, [-.49, .06, .068], [.49, 2.125, .095], finish);
  for (const e of [-1, 1]) strip(s, [e * .535 - .037, 0, .04], [e * .535 + .037, 2.19, .156], leaf === 'sliding' ? teak : iron);
  strip(s, [-.65, 2.13, .04], [.65, 2.24, .18], leaf === 'sliding' ? ash : stone);
  strip(s, [-.57, 0, .06], [.57, .057, .23], tile);
  if (leaf === 'crossed') {
    for (const y of [.27, 1.72]) strip(s, [-.46, y, .091], [.46, y + .124, .14], ash);
    s.tube([[-.4, .394, .105], [.4, 1.72, .105]], .055, teak, 4);
    plate(s, .16, 1.34, .107, .29, .18, ivory);
  } else if (leaf === 'bolted') {
    for (const y of [.29, 1.54]) strip(s, [-.48, y, .091], [.48, y + .084, .145], iron);
    plate(s, 0, 1.67, .099, .28, .28, red);
    if (!phone) for (const x of [-.36, .36]) for (const y of [.335, 1.58]) strip(s, [x - .022, y - .022, .14], [x + .022, y + .022, .16], brass);
  } else if (leaf === 'vented') {
    slats(s, .65, 1.25, .52, .102, 5, finish === red ? jade : ash);
    plate(s, 0, .12, .098, .85, .24, iron);
  } else {
    plate(s, 0, 1.12, .098, .78, .76, black);
    for (let i = -2; i <= 2; i++) plate(s, i * .154, 1.14, .104, .125, .7, finish === ash ? indigo : flax);
    strip(s, [-.465, 1.41, .101], [.465, 1.47, .141], teak);
    strip(s, [-.47, .11, .094], [.47, .18, .139], iron);
  }
  const x = sign * .44;
  strip(s, [x - .133, .92, .112], [x + .133, .975, .179], brass);
  strip(s, [x - .044, .845, .175], [x + .044, .95, .218], iron);
}
function belongings(s: Shape, what: Belonging, phone: boolean) {
  // The narrow high shelf leaves the step free. All the small objects
  // have an anchor on the stone or a cord reaching back to a peg.
  const line = (a: V3, b: V3, r = .016, paint = flax) => s.tube([a, b], r, paint, 5);
  const cylinder = (x: number, low: number, z: number, h: number, r: number, paint: Paint) =>
    s.tube([[x, low, z], [x, low + h, z]], r, paint, phone ? 6 : 9, true);
  strip(s, [-.242, 1.96, .025], [.242, 2.04, .2], teak);
  if (what === 'float' || what === 'bell') {
    const bell = what === 'bell';
    line([0, 1.96, .15], [0, 1.58, .15], .024);
    cylinder(0, 1.45, .15, .22, .127, bell ? brass : red);
    cylinder(0, 1.4, .15, .058, .158, bell ? iron : ivory);
    if (bell) cylinder(0, 1.31, .15, .1, .043, brass);
    else line([0, 1.4, .15], [0, 1.08, .15]);
  } else if (what === 'can') {
    strip(s, [-.239, 1.05, .02], [.239, 1.12, .29], iron);
    for (const x of [-.11, .11]) {
      const h = x < 0 ? .4 : .275;
      cylinder(x, 1.12, .174, h, .089, jade);
      cylinder(x, 1.12 + h, .174, .05, .04, brass);
      if (!phone) cylinder(x, 1.21, .174, .048, .092, red);
    }
  } else if (what === 'wick') {
    // The hank hangs from the high peg. One end has been pulled free
    // through the binding to trim a wick for the night shift.
    strip(s, [-.189, 1.05, .02], [.189, 1.12, .29], teak);
    cylinder(0, 1.12, .158, .136, .13, flax);
    cylinder(0, 1.254, .158, .033, .053, black);
    s.tube([[-.025, 1.896, .145], [-.097, 1.464, .162], [-.041, 1.374, .159],
      [.048, 1.384, .159], [.086, 1.473, .16], [.026, 1.9, .143], [0, 1.977, .138], [-.025, 1.896, .145]],
    .036, ivory, phone ? 4 : 6);
    strip(s, [-.106, 1.669, .098], [.098, 1.738, .216], indigo);
    line([.08, 1.684, .19], [.152, 1.333, .2], .014, ivory);
  } else if (what === 'braid' || what === 'cord' || what === 'net') {
    const net = what === 'net';
    for (let i = 0; i < (net ? 4 : 2); i++) {
      const x = net ? -.16 + i * .108 : -.062 + i * .124, length = what === 'braid' ? 1.2 : .75;
      s.tube([[x - .046, 1.97, .14], [x - .04, 2 - length, .18], [x, 1.94 - length, .18], [x + .04, 2 - length, .18], [x + .046, 1.97, .14]], net ? .009 : .022, i % 2 ? flax : ivory, 4);
    }
    if (net) for (const y of [1.31, 1.51, 1.71]) line([-.2, y, .167], [.21, y, .167], .011, jade);
  } else if (what === 'kite') {
    s.quad([-.22, 1.58, .14], [0, 1.03, .19], [.22, 1.58, .14], [0, 1.98, .137], red);
    line([-.219, 1.58, .146], [.219, 1.58, .146]);
    line([0, 1.97, .139], [0, .82, .195]);
    plate(s, .033, .83, .198, .104, .085, indigo);
  } else if (what === 'scale') {
    line([0, 1.97, .163], [0, 1.09, .163], .026, iron);
    for (let i = 0; i < 3; i++) cylinder(0, 1.13 + i * .104, .163, .093, .147 - .024 * i, brass);
    plate(s, 0, .82, .048, .29, .2, ivory);
  } else if (what === 'mail') {
    strip(s, [-.215, 1.28, .035], [.215, 1.65, .244], red);
    strip(s, [-.17, 1.5, .244], [.17, 1.55, .252], black);
    plate(s, .03, 1.53, .255, .18, .21, ivory);
  } else {
    const coat = what === 'coat';
    s.quad([-.17, .86, .18], [.17, coat ? .87 : 1.03, .21], [.134, 2, .14], [-.14, 2, .14], coat ? indigo : ivory);
    if (coat) for (const x of [-1, 1]) line([x * .136, 1.92, .154], [x * .194, 1.36, .194], .057, indigo);
    else plate(s, .074, 1.3, .229, .183, .677, red);
  }
}

// Marker grooves run across both weights, so a player coming from
// upstairs recognises the same three positions even with no colour.
function lamp(s: Shape, phone: boolean) {
  const { out, height, colour } = oil;
  strip(s, [-.28, 0, .032], [.28, .165, .49], tile);
  strip(s, [-.175, .165, .151], [.175, .265, .473], iron);
  const glow: Paint = { scan: 'plain', tint: colour, glow: .52, wet: .54 };
  s.tube([[0, .263, out], [0, .555, out]], .113, glow, phone ? 6 : 9);
  s.tube([[0, .555, out], [0, .603, out]], .181, iron, 8, true);
  s.tube([[0, .603, out], [0, .694, out]], .077, brass, 6, true);
  for (const e of [-1, 1]) strip(s, [e * .102 - .01, height - .15, .39], [e * .102 + .01, height + .15, .413], iron);
  for (const e of [-1, 1]) strip(s, [e * .208 - .023, .16, .06], [e * .208 + .023, .775, .415], iron);
  strip(s, [-.27, .775, .052], [.27, .842, .517], stone);
  if (!phone) s.tube([[-.06, .635, .32], [-.091, .721, .32], [0, .748, .32], [.091, .721, .32], [.06, .635, .32]], .011, iron, 4);
}
function weight(s: Shape, upper: boolean, phone: boolean) {
  lamp(s, phone);
  strip(s, [-.19, .841, .027], [.19, 2.04, .097], teak);
  strip(s, [-.066, .891, .096], [.066, 1.914, .13], black);
  for (const k of [0, 1, 2]) {
    const y = groove(k);
    strip(s, [-.23, y - .023, .116], [.23, y + .023, .169], k === 1 ? red : brass);
    for (let i = 0; i <= k; i++) plate(s, -.179 + i * .043, y + .046, .103, .024, .067, ivory);
  }
  for (const x of [-.069, .069]) s.tube([[x, .857, .157], [x, 2.085, .157]], .014, brass, 5);
  s.tube([[0, 2.039, .077], [0, 2.039, .225]], upper ? .101 : .077, brass, 7, true);
  if (upper) s.tube([[0, 2.039, .194], [.228, 2.149, .217], [.244, 2.508, .193]], .018, flax, 4);
  else strip(s, [-.17, .844, .221], [.17, .908, .319], red);
}
function crown(s: Shape, w: number) {
  plate(s, 0, 0, 0, w * 2, 2, tide);
  for (const e of [-1, 1]) s.at([e * (w * .5 - .034), 0, 0], 0, () => {
    slats(s, 1.7, .327, 1.22, .051, e < 0 ? 5 : 8, e < 0 ? jade : iron);
    for (const x of [-.85, 0, .85]) strip(s, [x - .038, .275, .089], [x + .038, 1.687, .188], e < 0 ? iron : red);
    strip(s, [-.936, 1.558, .034], [.936, 1.685, .328], stone);
    plate(s, .51, 1.034, .152, .36, .172, ivory);
  });
  strip(s, [-.114, .319, .086], [.114, 1.898, .29], iron);
  for (let i = 0; i < 3; i++) plate(s, 0, .618 + i * .128, .291, .21, .055, brass);
}
// The return keeps the actual taper of the two piers. A full-height
// square projection here would cut across a walking floor again.
export function returnWall(s: Shape, e: number, phone: boolean) {
  const x = -e * 2, inside = -e;
  const set = (at: number, thick: number, y: number, h: number, wall: Paint) => {
    const u = x + inside * thick / 2;
    s.box([u - thick / 2, y, at], [u + thick / 2, y + h, -.972], wall, { skip: (e < 0 ? 'x' : 'X') + 'y' });
  };
  const down = x + e * .37, f = -.881;
  // Visible on the far bank, a rain leader, a sump and a tide staff.
  if (e < 0) {
    s.tube([[down, WATER - .2, f + .14], [down, 12.27, f + .14], [down, 12.49, f], [down, 52.48, f]], .093, jade, phone ? 6 : 9);
    strip(s, [down - .191, 52.34, -1.079], [down + .191, 52.846, -.714], iron);
    strip(s, [down - .254, 52.763, -1.087], [down + .254, 52.916, -.681], brass);
  } else {
    strip(s, [down - .119, WATER, -1.02], [down + .119, 18.294, -.955], ivory);
    for (let k = 0; k < 24; k++) plate(s, down, WATER + .187 + k * .25, -.951, k % 4 ? .079 : .205, .06, k % 4 ? black : red);
  }
  for (const [j, y] of bay.rows.entries()) {
    set(-4.129, .044, y, j === 6 ? .343 : .752, j < 2 ? tide : tile);
    set(-4.108, .061, y + (j === 6 ? .343 : .752), .067, j % 2 ? ivory : jade);
    if (e < 0) {
      strip(s, [down - .154, y + .18, -.999], [down + .154, y + .292, -.756], j % 2 ? brass : iron);
      if (!phone) s.tube([[down, y + .396, f], [down, y + .581, f]], .108, jade, 8);
    }
    const a = x + e * 1.144;
    // Broad courses have been patched an odd stone at a time, not at
    // the same heights on the opposite pier.
    plate(s, a, y + .059, -.993, 1.064, j < 2 ? .568 : .275, j < 2 ? tide : stone);
    plate(s, a + e * .212, y + (e > 0 ? 1.017 : 1.238), -.992, .311, .386, e > 0 ? ivory : jade);
    for (let k = 0; k <= j; k++) plate(s, a + e * .212, y + (e > 0 ? 1.055 : 1.276) + k * .045, -.987, k === j ? .22 : .118, .026, red);
    if (j === 6) continue;
    s.at([a + e * .98, y, -1], 0, () => {
      slats(s, 1.163, j % 2 ? .684 : 1.026, j % 2 ? 1.432 : .748, .023, j % 2 ? 8 : 4, (j + e) % 3 ? iron : jade);
      strip(s, [-.697, 2.162, 0], [.697, 2.251, .186], j % 2 ? stone : red);
      if (j % 2) strip(s, [-.047, .642, .023], [.047, 2.172, .14], jade);
    });
  }
}
export function sinkerRow(s: Shape, j: number, wide: number, high: number, phone: boolean): void {
  const w = wide / 2, pair = households[j];
  if (!pair) { crown(s, w); return; }
  const working = sumpRows.some(k => k === j);
  for (const k of [0, 1] as const) {
    const e = k ? 1 : -1, [lime, finish, leaf, thing] = pair[k];
    plate(s, e * w / 2, 0, 0, w, high, lime);
    plate(s, e * w / 2, .006, .008, w, .792, j ? tile : tide);
    plate(s, e * w / 2, .793, .009, w, .058, j ? jade : ivory);
    s.at([e * (w - .814), 0, 0], 0, () => {
      joinery(s, finish, leaf, -e, phone);
      const base = (e < 0 ? j % 3 : (j + 2) % 3) * .144 + 2.96, tall = Math.min(high - base - .444, j === 1 || j === 3 ? 1.86 : 1.109);
      const screen = (j + k) % 3;
      if (screen === 0) slats(s, 1.178, base, tall, .039, j === 1 ? 7 : 5, jade);
      else {
        plate(s, 0, base, .036, 1.163, tall, black);
        for (const x of [-.572, 0, .572]) strip(s, [x - .035, base, .033], [x + .035, base + tall, .139], teak);
        strip(s, [-.613, base + tall * .574, .055], [.613, base + tall * .574 + .075, .158], ash);
        plate(s, e * .284, base, .051, .478, tall * (screen === 2 ? .61 : .92), j === 4 ? red : cold);
        strip(s, [-.667, base - .083, .016], [.667, base, .211], stone);
      }
      strip(s, [-.717, base + tall, .011], [.717, base + tall + .128, .198], stone);
      if (high > 6) {
        plate(s, 0, high - .889, .026, 1.09, .426, j === 1 ? jade : black);
        for (const x of [-.29, .29]) strip(s, [x - .041, high - .969, .02], [x + .041, high - .388, .12], stone);
      }
    });
    s.at([e * .516, 0, 0], 0, () => belongings(s, thing, phone));
    if (j === 4 && k === 1 || j === 2 && k === 0) {
      // A short sail rolled on a stick under the window.
      const x = e * 1.165, color = j === 4 ? ivory : indigo;
      s.tube([[x - .731, 2.75, .307], [x + .731, 2.75, .307]], .081, color, 6, true);
      for (const a of [-.563, .547]) s.tube([[x + a, 2.91, .058], [x + a, 2.76, .307], [x + a, 2.61, .342]], .024, flax, 4);
    }
  }
  // The two oil lamps are set down where the lower hook will take
  // the weight. An empty channel runs up the four unworked landings.
  if (working) weight(s, j === 3, phone);
  else {
    strip(s, [-.124, .042, .021], [.124, 2.432, .108], stone);
    strip(s, [-.059, .32, .083], [.059, 2.374, .151], jade);
    for (const y of [.497, 1.917]) strip(s, [-.091, y, .134], [.091, y + .077, .171], brass);
  }
  const wing = (j % 3) * .27;
  strip(s, [-w, 2.368, .022], [w - .08, 2.534, .341 + wing], j === 1 || j === 3 ? jade : iron);
  strip(s, [-w, 2.395, .339 + wing], [w - .08, 2.455, .387 + wing], j % 2 ? brass : ash);
  for (const e of [-1, 1]) {
    const x = e * (w - .328);
    s.tube([[x, 2.501, .264 + wing], [x, 2.904, .042]], .035, iron, 4);
  }
}
