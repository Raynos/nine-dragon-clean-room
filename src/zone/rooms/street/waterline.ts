// Fixtures for the streets below the tram line. All drawings are in the
// sill frame. The shop wall is z=0, the inside is towards negative z.
import { hang } from '../../../look/green/washing';
import type { Paint, Shape } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, INOX, PAPER, RED_WOOD, STEEL, WOOD, can, p, painted, plain, type RGB } from '../../../look/things/make';
import type { BuiltRoom } from '../open/sites';
import type { StreetBlock } from './block';
import type { Frame } from './build';
import { depthOf, type StreetSite } from './plan';
import type { Finish } from './shopfront';
import { clad } from './walls';
import { fitted } from './workshops';

type Use = 'mail' | 'clay' | 'boat' | 'ferry' | 'mould' | 'pot' | 'bar' | 'flue' | 'wash';
interface Style extends Omit<Finish, 'pattern'> { use: Use }
const salt = p('tile-worn', [.79, .94, .96], { wet: .64, grime: .38 });
const blue = painted([.034, .151, .32], { wet: .66, grime: .44 });
const clay = p('tile-brown', [1.06, .67, .48], { wet: .22, grime: .48 });
const iron = p('metal-sheet', [.37, .38, .41], { grime: .57, wet: .19 });
const wet = p('wood-planks', [.86, .73, .51], { wet: .69, grime: .45 });
const soot = p('metal-flaking', [.58, .49, .45], { grime: .73, wet: .25 });
const rock = p('concrete-stained', [.47, .52, .61], { wet: .64, grime: .76 });
const yellow = painted([.62, .31, .04], { wet: .26, grime: .52 });

function style(use: Use, front: Paint, rear: Paint, colour: RGB, cloth: RGB, warm: RGB): Style {
  return { use, front, rear, roof: rear === wet ? iron : rear, trim: painted(colour, { grime: .51, wet: .36 }),
    lamp: warm, colour, cloth, warm, footway: use === 'ferry' || use === 'mail', ...(use === 'wash' && { setDown: true }) };
}

const styles = {
  mail: style('mail', clay, wet, [.16, .31, .29], [.95, .9, .72], [1, .78, .47]),
  clay: style('clay', salt, wet, [.29, .098, .04], [.87, .74, .55], [.84, .96, 1]),
  boat: style('boat', wet, iron, [.035, .2, .27], [.88, .78, .63], [1, .69, .35]),
  ferry: style('ferry', p('plaster-teal', [.92, .94, .8], { wet: .43, grime: .39 }), wet,
    [.021, .13, .22], [.87, .96, .93], [.93, .92, .7]),
  mould: style('mould', soot, iron, [.33, .27, .054], [1, .88, .52], [1, .61, .35]),
  pot: style('pot', iron, clay, [.43, .09, .023], [.94, .7, .41], [1, .49, .23]),
  bar: style('bar', clay, iron, [.08, .19, .22], [1, .94, .76], [.92, .84, .55]),
  flue: style('flue', iron, soot, [.31, .27, .21], [.77, .82, .82], [.72, .91, 1]),
  wash: style('wash', rock, rock, [.057, .106, .099], [.47, .61, .66], [1, .55, .24]),
};

const strip = (s: Shape, x: number, y: number, z: number, h: number, w: number, paint: Paint) =>
  s.box([x - w / 2, y, z], [x + w / 2, y + h, z + .014], paint);

// Side wall display. A cabinet at the front, a seated resident or a
// three-dimensional tool gets priority. A hanging story-piece stays on its
// own side of the centre line even in narrow through passages.
function panel(room: BuiltRoom, q: StreetSite) {
  const { made } = room;
  const d = made.line.seed % 2 ? -1 : 1;
  for (const z of [-.93, -1.76, -2.59]) for (const side of [d, -d]) {
    const x = (q.wide / 2 - .058) * side;
    const blocks = made.solids.some(({ at: [u, v, w], half: [a, b, c] }) =>
      Math.abs(x - side * .13 - u) < a + .134 && Math.abs(1.595 - v) < b + .425 && Math.abs(z - w) < c + .394);
    if (!blocks && !made.stands.some(p => Math.abs(p.at[0] - x) < .5 && Math.abs(p.at[2] - z) < .65)) return { x, z, side };
  }
}

function rack(f: Frame, q: StreetSite, room: BuiltRoom, style: Style): void {
  const { s } = f, { use, trim } = style, n = room.made.line.seed, shelf = panel(room, q);
  if (!shelf) return;
  const { x, z, side } = shelf;
  s.at([x, 1.217, z], -side * 90, () => {
    const a = f.near;
    for (const x of [-.264, .264]) s.box([x - .033, -.02, -.064], [x + .033, .746, .011], trim);
    s.box([-.365, .003, .002], [.365, .051, .136], use === 'wash' ? WOOD : STEEL);
    if (use === 'wash') {
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * .132;
        s.tube([[x, .471, -.057], [x, .517, .123]], .02, WOOD, 5);
        if (n % 5 === j || (j === 1 && q.id.endsWith('-hole'))) continue;
        a.box([x - .046, .12 + (j % 3) * .077, .051], [x + .046, .516, .069], j % 2 ? PAPER : salt);
        a.box([x - .017, .46, .07], [x + .017, .498, .088], INOX);
      }
    } else if (q.owner === 'riverside') {
      // Small clay tablets in a draining frame. The two lines on each
      // tablet trace the roof or the prow someone has seen on the water.
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * .217, y = n % 3 === j ? .568 : .368 + .046 * j;
        s.box([x - .093, .051, .023], [x + .093, y, .066], j === 1 ? clay : salt);
        const ink = j === 1 ? CHINA : blue, peak = ((n + j) % 5 - 2) * .017;
        a.tube([[x - .074, y - .167, .066], [x + peak, y - .091, .066], [x + .073, y - .19, .066]], .012, ink, 4);
        strip(a, x, y - .236, .066, .019, .144, ink);
      }
    } else {
      // Foundry samples retain the casting numbers on the hot side. The
      // corresponding negative hangs from two hooks on the opposite side.
      s.box([-.26, .054, -.007], [.26, .674, .011], soot);
      const circle = n % 3 === 1;
      for (const x of [-.13, .13]) {
        const y = x < 0 ? .47 : .31, rim = x < 0 ? BRASS : INOX;
        if (circle) {
          const path = Array.from({ length: 9 }, (_, j) => [x + .09 * Math.cos(j * Math.PI / 4),
            y + .09 * Math.sin(j * Math.PI / 4), .069] as const);
          s.tube(path, .021, rim, 6);
          s.box([x - .018, y + .087, .005], [x + .018, y + .118, .109], STEEL);
        } else {
          const l = .18 + (n % 4) * .05;
          s.box([x - .072, .051, .011], [x + .072, .051 + l, .124], rim);
          s.box([x - .04, .051 + l, .021], [x + .04, y + .216, .096], rim);
        }
        for (let j = 0; j < 2 + n % 3; j++) strip(a, x - .046 + .031 * j, .111, circle ? .011 : .124, .042, .017, yellow);
      }
    }
  });
}

function quay(f: Frame, room: BuiltRoom, q: StreetSite, x: number, style: Style) {
  const { s, wet: water } = f, a = f.near, n = room.made.line.seed;
  const side = q.wide / 2 + .102, jamb = q.hole.wide / 2 + .119;
  // The same two water levels across both sides of a door. The blue
  // band breaks at the jamb. A hand-width above it the plaster is dry.
  for (const d of [-1, 1]) {
    const mid = d * (side + jamb) / 2, width = side - jamb;
    strip(s, mid, .222, .003, .132, width, blue);
    strip(s, mid, .388, .003, .031, width, blue);
    water.box([mid - width / 2, .042, .001], [mid + width / 2, .21, .011], wet, { skip: 'zyxXY' });
  }
  if (style.use === 'mail' || style.use === 'clay') {
    const y = 1.09 + n % 5 * .08;
    s.box([x - .244, y - .117, .003], [x + .244, y + .21, .074], style.use === 'mail' ? BRASS : clay);
    strip(s, x, y, .074, .069, .371, DARK);
    // One hinged lip is held open by the corner of an uncollected tile.
    const half = n % 2 ? .13 : .078;
    a.box([x - .208, y + .069, .075], [x + .208, y + .109, .075 + half], BRASS);
    a.box([x - .114, y + .007, .087], [x + .028, y + .049, .163], n % 2 ? salt : clay);
    for (const d of [-1, 1]) for (const h of [y - .056, y + .156])
      strip(a, x + d * .194, h, .077, .022, .022, INOX);
    if (style.use === 'clay') {
      s.box([x - .207, 1.896, 0], [x + .21, 1.928, .145], RED_WOOD);
      for (const d of [-1, 1]) strip(s, x + d * .109, 1.928, .047, .217, .168, d > 0 ? blue : clay);
    }
  } else {
    s.box([x - .108, .46, 0], [x + .108, 2.162, .035], WOOD);
    const height = 1.18 + n % 4 * .166;
    for (let k = 0; k < 11; k++) strip(a, x + (k % 4 === 0 ? .021 : -.018), .573 + .134 * k, .035,
      .018, k % 4 === 0 ? .149 : .073, CHINA);
    s.box([x - .119, height, .04], [x + .116, height + .078, .132], style.use === 'boat' ? BRASS : salt);
    if (style.use === 'boat') {
      s.tube([[x, .704, .087], [x, .738, .153], [x, .853, .132]], .023, BRASS, 5);
      for (let j = 0; j < 3; j++) a.tube(Array.from({ length: 13 }, (_, k) => [x + (.171 - j * .024) * Math.sin(k * Math.PI / 6),
        .649 + (.207 - j * .018) * Math.cos(k * Math.PI / 6), .1 + j * .021] as const), .012, PAPER, 4);
    } else {
      const y = 1.965;
      s.tube([[x - .237, y, 0], [x - .237, y, .153], [x + .237, y, .153], [x + .237, y, 0]], .014, STEEL, 4);
      hang(f.cloth, 'towel', [x - .159, y, .153], { seed: n, near: f.phone ? 0 : 1, size: .47, smooth: .6,
        dye: n % 2 ? style.cloth : [.4, .66, .86], hem: .032, pegs: { to: a } });
    }
  }
}

function furnace(f: Frame, room: BuiltRoom, q: StreetSite, x: number, style: Style) {
  const { s, phone } = f, n = room.made.line.seed, a = f.near, d = Math.sign(x), { use, trim } = style;
  const hot = plain([.88, .154, .022], { glow: .47 });
  if (use === 'flue') {
    // The stack returns through the wall, clear of the stairs over the door.
    s.tube([[x, .395, -.009], [x, .395, .147], [x, q.high - .217, .147],
      [x, q.high - .217, -.014]], .087, soot, phone ? 6 : 10);
    for (const y of [.499, q.high - .462]) {
      can(s, [x, y, .147], .106, .058, STEEL, 6);
      for (const i of [-1, 1]) strip(a, x + i * .147, y, .002, .065, .079, iron);
    }
    const vent = 1.15 + n % 5 * .07;
    for (let j = 0; j < 3; j++) strip(s, x, vent + .111 * j, .227, .036, .079, j === 1 ? hot : BRASS);
  } else if (use === 'bar') {
    s.box([x - .211, .676, 0], [x + .211, 1.885, .04], iron);
    for (const y of [.688, 1.166]) s.box([x - .228, y, .039], [x + .228, y + .045, .163], trim);
    for (let i = -1; i <= 1; i++) {
      const high = 1.52 + .084 * ((i + n + 1) % 4), mid = x + i * .119;
      s.box([mid - .039, .733, .047], [mid + .039, high, .125], i ? INOX : BRASS);
      strip(a, mid, high - .113, .126, .036, .056, DARK);
    }
  } else {
    const y = use === 'pot' ? 1.59 : 1.25;
    s.box([x - .222, .595, 0], [x + .222, 1.988, .042], soot);
    s.box([x - .192, y - .192, .042], [x + .192, y + .192, .072], DARK);
    const outline = use === 'pot' ? 10 : 4 + n % 3;
    s.tube(Array.from({ length: outline + 1 }, (_, j) => [x + .151 * Math.cos(2 * Math.PI * j / outline),
      y + .151 * Math.sin(2 * Math.PI * j / outline), .078] as const), .032, use === 'pot' ? INOX : BRASS, 5);
    if (use === 'pot') {
      s.tube([[x, y, .079], [x, y, .204]], .047, BRASS, 7);
      const r = .385 + n % 4 * .107;
      s.tube([[x, y, .143], [x + d * .083, y - r, .143]], .037, INOX, 5);
      s.box([x + d * .083 - .055, y - r - .072, .08], [x + d * .083 + .055, y - r + .056, .218], RED_WOOD);
    } else {
      for (const h of [.74, 1.68]) {
        strip(s, x, h, .044, .08, .334, trim);
        strip(a, x, h + .018, .059, .019, .154 + n % 3 * .04, h < 1 ? BRASS : hot);
      }
    }
  }
  if (q.rear) {
    // The six freestanding scrap stores have side faces towards the yard.
    const length = depthOf(q), w = q.wide / 2 + .119;
    for (const v of [-w, w]) {
      s.box([v - .024, 2.161, -length], [v + .024, 2.345, .016], yellow);
      for (let j = .17; j < length; j += 1.14)
        s.box([v - .037, .124, -j - .114], [v + .037, 2.166, -j], trim);
    }
    const loose = q.wide / 2 - .246;
    for (const z of [-length - .028, -.387])
      for (const v of [-loose, loose]) strip(s, v, .262, z, .51, .134, yellow);
  }
}

function watch(f: Frame, room: BuiltRoom, q: StreetSite, x: number, style: Style) {
  const { s } = f, n = room.made.line.seed, width = q.wide / 2 + .11;
  // The white line turns up by the last peg. The old window circuit
  // remains with the watchman. No fixed lamp above the sill.
  for (const d of [-1, 1]) {
    const h = q.hole.wide / 2 + .119;
    strip(s, d * (width + h) / 2, .665, .003, .026, width - h, CHINA);
  }
  strip(s, x, .691, .003, .429, .026, CHINA);
  s.box([x - .215, .045, 0], [x + .215, .133, .244], rock);
  const at = [x, .133, .128] as const;
  can(s, at, .094, .047, DARK, 8);
  can(s, [x, .18, at[2]], .074, .181, plain(style.warm, { glow: .28 }), 8);
  can(s, [x, .361, at[2]], .097, .039, INOX, 8);
  s.tube([[x - .09, .38, .128], [x - .066, .52, .128], [x + .066, .52, .128], [x + .09, .38, .128]], .009, DARK, 4);
  s.lamp({ at: [x, .281, .236], kind: 'lamp', power: 2.6, reach: 1.57, colour: style.warm, few: true });
  const top = 1.986 + .05 * (n % 3), hook = -x;
  s.tube([[hook - .271, top, 0], [hook - .271, top, .146],
    [hook + .271, top, .146], [hook + .271, top, 0]], .02, WOOD, 6);
  const white = n % 3 === 0;
  hang(f.cloth, white ? 'towel' : 'check', [hook - .229, top, .146], { seed: n, near: f.phone ? 0 : 1,
    size: white ? .65 : .39, dye: white ? [.85, .83, .71] : style.cloth,
    hem: .029, smooth: .58, pegs: { to: s } });
}

export function lowerStreet(b: StreetBlock, family: Use) {
  const skin = styles[family];
  return fitted(b, skin, (f, room, q, style) => {
    const n = room.made.line.seed, side = q.purpose === 'secret' || n % 2 ? -1 : 1;
    const x = side * (q.hole.wide + q.wide) / 4;
    clad(f, room, q, style);
    if (q.owner === 'riverside') quay(f, room, q, x, style);
    else if (q.owner === 'foundry') furnace(f, room, q, x, style);
    else watch(f, room, q, x, style);
    rack(f, q, room, style);
  });
}
