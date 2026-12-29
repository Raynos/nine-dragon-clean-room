// The last shared water line of the block, where the theatre hands wash their
// cloth. The two landings, the gallery roof and the far stair all move apart.
// Work in their own metres, right down to the individual breakaway steps.
import type { PieceSpec } from '../../kit/apart';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { FALLEN } from '../../look/terrace/city';
import terrace from '../../look/terrace/house-city.json';
import { BARE, BRASS, cloth, DARK, dye, hung, p, plain, RED_WOOD, STEEL, turned, wire, WOOD, ZINC } from '../../look/things/make';
import { birdCage } from '../../look/things/market';
import type { Finish } from '../../look/things/room';
import { wheel } from '../../look/things/work';

const JADE = p('metal-green', [1.3, 1.75, 1.7], { grime: .64, wet: .3 });
const RUST = p('metal-flaking', [1.8, .88, .54], { grime: .85 });
const TEA = p('tile-white', [.46, .61, .54], { grime: .64 });
const INK = p('tile-worn', [1, 1.38, 1.52], { grime: .7 });
const RUB = p('concrete-stained', [1.65, 1.51, 1.18], { grime: .44 });
const RED = plain([.48, .045, .018], { wet: .44 });
const GREEN = plain([.066, .21, .159], { wet: .46 });
const BLACK = plain([.023, .019, .017]);
const H = 3.2;
const INDIGO = p('concrete-plain', [.22, .4, .69], { grime: .42 });
const LACQUER = p('concrete-stained', [1.1, .12, .066], { grime: .42, wet: .37 });
const SAND = plain([.63, .43, .18]);
const CANVAS = p('concrete-plain', [1.85, 1.75, 1.53], { grime: .32 });
const PORCELAIN = plain([.61, .57, .44], { wet: .15 });

/** The sloping iron below the steps. Vertical ends meet at the actual panel
 * boundaries. One bolt plate stays on the inner flight when the outer goes. */
function stringer(s: Shape, x: number, y: number, z: number, rise: number, face: Paint): void {
  const a = y + rise * .42, b = a - rise, depth = .19;
  for (const side of [-1, 1]) {
    const out = side * (z - .036), back = out - side * .11;
    for (const [at, sign] of [[out, side], [back, -side]]) {
      const l = sign < 0 ? b : a, r = sign < 0 ? a : b;
      s.quad([-x * sign, l - depth, at], [x * sign, r - depth, at], [x * sign, r, at], [-x * sign, l, at], face);
    }
    const lo = Math.min(out, back), hi = Math.max(out, back);
    s.quad([-x, a, hi], [x, b, hi], [x, b, lo], [-x, a, lo], STEEL);
    s.quad([-x, a - depth, lo], [x, b - depth, lo], [x, b - depth, hi], [-x, a - depth, hi], DARK);
    for (const [end, top] of [[-1, a], [1, b]]) {
      const left = end > 0 ? hi : lo, right = end > 0 ? lo : hi;
      s.quad([end * x, top - depth, left], [end * x, top - depth, right], [end * x, top, right], [end * x, top, left], RUST);
    }
    s.box([-.07, y - .11, side * (z - .039) - .018], [.07, y + .09, side * (z - .039) + .018], face);
    s.tube([[0, y - .058, out], [0, y - .058, side * (z - .01)]], .031, ZINC, 6, true);
  }
}

/** A 20 mm angle let into the stone. Its exposed ends still have paint. */
function grip(s: Shape, x: number, y: number, z: number, seed: number): void {
  const r = dice(seed), w = .072 + .02 * r(), end = z - .022;
  const left = -end + .13 + .08 * r(), right = end - .12 - .09 * r();
  s.box([x - w, y - .018, -end], [x - .004, y + .002, end], DARK, { skip: 'xy' });
  for (const [a, b] of [[-end, left], [right, end]]) {
    s.box([x - w + .003, y - .032, a], [x - .002, y + .004, b], dye(RUB, .69 + .34 * r()), { skip: 'xy' });
  }
  const worn = left + (right - left) * (.1 + .22 * r());
  s.quad([x - w + .016, y + .004, right - .03], [x - .02, y + .004, right - .11],
    [x - .018, y + .004, worn], [x - w + .021, y + .004, worn + .09], r() > .25 ? ZINC : RUST);
}

/** No strip crosses from one slab to another. The wide outside panels share
 * two rises. The old house has four steeper flights in alternating directions. */
export function finishSlab(s: Shape, section: string, piece: PieceSpec, seed: number): void {
  const { id, box: { hx, hy, hz } } = piece;
  const stair = section === 'stair', old = section === 'old';
  if ((stair && /^d-[io]-/.test(id)) || (old && id.includes('-s'))) {
    const back = old && Number(id[1]) % 2 === 0;
    s.at([0, 0, 0], back ? 180 : 0, () => {
      const outside = id.startsWith('d-o-');
      grip(s, hx, hy, hz, seed);
      stringer(s, hx, -hy, hz, outside ? H / 6 : 2 * hy, outside ? RUST : old ? STEEL : JADE);
    });
    return;
  }
  if (section === 'hall' && id === 'c4-4') grip(s, hx, hy, hz, seed);
  if (!stair && !old && section !== 'seam') return;
  const r = dice(seed), gallery = /^g-\d/.test(id);
  if (stair || old) {
    // Fired tile alongside the walls and the old expansion joints.
    for (const edge of [-1, 1]) {
      const z = edge * (hz - .126);
      s.box([.018 - hx, hy - .015, z - .105], [hx - .018, hy + .003, z + .105], INK, { skip: 'y' });
      const x = (hx - .52) * (1.4 * r() - .7);
      s.box([x, hy - .018, z - .099], [x + .205, hy + .005, z + .099], r() > .43 ? RUST : JADE, { skip: 'y' });
    }
    if (id === 'd-top') grip(s, hx, hy, hz, seed);
    if (id === 'e-top' || id.endsWith('-turn')) s.at([0, 0, 0], id[1] === '0' || id[1] === '2' ? 0 : 180, () => grip(s, hx, hy, hz, seed));
  }
  if (section === 'seam') {
    // A narrow runoff grate on the exposed side. The edging stops dead at
    // the jump. The ties and brackets continue underneath the broken lip.
    if (id !== 'g-turn') {
      const x = hx - .265;
      s.box([x - .083, hy - .02, .03 - hz], [x + .083, hy + .002, hz - .03], BLACK, { skip: 'y' });
      for (let z = .045 - hz; z < hz - .07; z += .118)
        s.box([x - .09, hy - .006, z], [x + .09, hy + .004, z + .062], r() < .13 ? RUST : STEEL, { skip: 'xXyzZ' });
      s.box([hx - .087, -hy - .032, .015 - hz], [hx - .003, hy + .004, hz - .015], RUST, { top: RUB });
    }
    if (gallery) {
      s.box([.015 - hx, hy - .016, .02 - hz], [.34 - hx, hy + .003, hz - .02], INK, { skip: 'y' });
      for (const z of [-.97, .97]) s.box([.03 - hx, -hy - .15, z], [hx - .065, -hy + .01, z + .11], DARK, { skip: 'Y' });
      if (id === 'g-7') s.at([0, 0, 0], -90, () => grip(s, hz, hy, hx, seed));
    }
  }
}

/** In the rest of the room only one side of a wall can be seen. Face +z,
 * local z=0 against the plaster. Leave the backs of the fittings out. */
function cabinet(s: Shape, x: number, y: number, w: number, h: number, colour: Paint): void {
  s.box([x - w, y - h, 0], [x + w, y + h, .049], DARK, { skip: 'z' });
  s.box([x - w + .02, y - h + .02, .047], [x + w - .02, y + h - .02, .065], colour, { skip: 'z', bevel: .006 });
  for (const k of [-.67, .67]) s.box([x - w, y + k * h - .038, .046], [x - w + .037, y + k * h + .038, .079], STEEL);
  s.box([x + w - .083, y - .055, .059], [x + w - .054, y + .055, .092], BRASS);
}

/** A board of independent meters. One house has its own new porcelain dial. */
function meters(s: Shape, count: number, spare: number): void {
  const w = count * .18;
  s.box([-w - .045, -.33, 0], [w + .045, .33, .027], WOOD, { skip: 'z' });
  for (let i = 0; i < count; i++) {
    const x = -w + i * .36 + .18, metal = i === spare ? TEA : i % 2 ? JADE : STEEL;
    s.box([x - .15, -.235, .025], [x + .15, .22, .068], metal, { skip: 'z' });
    wheel(s, [x, .06, .078], .108, .035, STEEL, i === spare ? PORCELAIN : SAND, 14);
    for (let n = -2; n <= 2; n++) {
      const tick = (r: number, d: number): V3 => [x + r * Math.sin(.77 * n + d), .06 + r * Math.cos(.77 * n + d), .099];
      s.quad(tick(.079, -.072), tick(.079, .072), tick(.098, .072), tick(.098, -.072), n === 2 ? RED : BLACK);
    }
    s.tube([[x, .049, .103], [x + .06 * Math.sin(2 * i + spare), .108, .103]], .008, BLACK, 4);
    s.box([x - .08, -.147, .065], [x + .08, -.093, .073], BLACK, { skip: 'z' });
    for (const q of [-1, 1]) s.box([x + q * .055 - .012, -.308, .032], [x + q * .055 + .012, -.23, .06], RUST);
  }
  s.box([-w, -.33, .027], [w, -.285, .066], DARK);
  s.tube([[0, -.3, .04], [0, -.388, .04], [0, -.415, 0]], .021, STEEL, 6);
}

/** The theatre's crane painted on a practice board. Two coats lost on the
 * bottom left corner, just the last stroke of each feather still bright. */
function crane(s: Shape, board: Paint): void {
  s.box([-.38, -.54, 0], [.38, .54, .026], WOOD, { skip: 'z' });
  s.quad([-.355, -.47, .028], [.36, -.52, .028], [.36, .52, .028], [-.36, .52, .028], board);
  for (const k of [-1, 1]) s.box([-.4, k * .51 - .019, .021], [.4, k * .51 + .019, .044], RED_WOOD, { skip: 'z' });
  const stroke = (path: [number, number][], colour: Paint, z: number, width: number) => {
    const pts = path.map(([x, y]) => [x, y, z] as V3);
    s.tube(pts, width, colour, 5, true);
  };
  for (const x of [.02, .08]) stroke([[x, -.08], [x - .012, -.22], [x - .08, -.325], [x - .15, -.34]], SAND, .04, .009);
  s.quad([-.088, -.08, .044], [.049, -.15, .044], [.269, -.048, .044], [.005, .044, .044], RUB);
  stroke([[-.06, -.07], [-.117, -.039], [-.151, .019], [-.12, .11], [-.09, .157], [-.12, .217], [-.191, .224]], CANVAS, .046, .022);
  stroke([[-.181, .225], [-.277, .205]], SAND, .047, .012);
  stroke([[-.179, .244], [-.147, .25]], RED, .05, .014);
  for (let i = 0; i < 6; i++) {
    const u = i / 5, x = .038 + .246 * u, y = .104 + .273 * Math.cos(1.64 * u);
    const z = .047 + .002 * i;
    s.quad([-.05, -.054, z], [.079 + .044 * u, -.046, z], [x + .014, y, z], [x - .032, y - .07, z], i % 2 ? SAND : CANVAS);
  }
  wire(s, [-.29, .51, .02], [0, .687, .022], .02, .009, DARK);
  wire(s, [0, .687, .022], [.29, .51, .02], .01, .009, DARK);
  s.tube([[0, .69, 0], [0, .69, .04]], .014, BRASS, 5, true);
}

/** Washed sleeves clipped to a wall rack. Keep the cloth well behind the
 * arms of the fighters. */
function drying(s: Shape, seed: number, count: number, depth = .066): void {
  const r = dice(seed), wide = .22 * count, cloths = [LACQUER, CANVAS, INDIGO, GREEN];
  s.tube([[-wide, 0, 0], [-wide, 0, depth], [wide, 0, depth], [wide, 0, 0]], .019, WOOD, 6);
  for (let i = 0; i < count; i++) {
    const x = .44 * i - wide + .045, length = .34 + .44 * r();
    hung(s, [x, x + .34], 0, length, depth + .005, cloths[(i + seed) % cloths.length], { folds: 3, deep: .016, seed: i + seed, fine: .75 });
    for (const j of [.036, .303]) s.box([x + j - .012, -.06, depth - .011], [x + j + .012, .04, depth + .029], BARE);
  }
}

/** A rehearsal coat left to dry. The piping follows the folds of the body,
 * down one side of the neck and across the other. */
function coat(s: Shape, colour: Paint): void {
  s.box([-.059, .09, 0], [.059, .221, .048], WOOD, { skip: 'z' });
  s.tube([[0, .15, .041], [0, .151, .086], [0, 0, .068]], .014, BRASS, 6);
  s.tube([[-.383, -.035, .06], [0, .012, .06], [.383, -.035, .06]], .022, BARE, 6, true);
  const body = (u: number, v: number, lip = 0): V3 => {
    const fold = Math.sin(20 * u + v) + .4 * Math.sin(38 * u - v);
    return [(u - .5) * (.82 - .2 * v), (v - 1) * 1.19 - .039 * Math.abs(u - .5) + fold * .014 * (1 - v), .075 + .016 * fold + lip];
  };
  cloth(s, body, 14, 4, colour, { one: true });
  cloth(s, (u, v) => body(u, .033 + .037 * v, .004), 14, 1, SAND, { one: true });
  for (const side of [-1, 1]) {
    const sleeve = (u: number, v: number, lip = 0): V3 => {
      const a = side === 1 ? u : 1 - u;
      return [side * (.27 + .24 * a + .16 * (1 - v)), -.018 + (v - 1) * .53 - .13 * a, .061 + .012 * Math.sin(12 * u - v) + lip];
    };
    cloth(s, sleeve, 6, 3, colour, { one: true });
    cloth(s, (u, v) => sleeve(u, .067 + .081 * v, .005), 6, 1, SAND, { one: true });
    cloth(s, (u, v) => body(.46 + .066 * u + side * (.226 * v - .058), .57 + .425 * v, .009), 2, 7, CANVAS, { one: true });
  }
  for (let i = 0; i < 4; i++) s.box([-.036, -.42 - i * .1, .089], [.052, -.401 - i * .1, .105], SAND);
}

/** Enameled hot-water line. The two bends disappear into the wall above and
 * below it. Short straps on the masonry hold up the flanges. */
function riser(s: Shape, height: number, tap: number): void {
  s.tube([[0, .08, -.03], [0, .08, .025], [0, .135, .064], [0, height - .15, .064],
    [0, height - .083, .027], [0, height - .083, -.02]], .056, JADE, 8);
  const straps = [.28, height - .28, tap - .27, tap + .23];
  for (let y = 2.3; y < height - .75; y += 2.65) if (Math.abs(y - tap) > .65) straps.push(y);
  for (const y of straps) {
    s.box([-.13, y - .026, 0], [.13, y + .026, .06], RUST, { skip: 'z' });
    s.tube([[0, y - .048, .064], [0, y + .048, .064]], .077, STEEL, 8, true);
  }
  s.tube([[0, tap, .058], [0, tap, .176]], .041, BRASS, 8, true);
  const at = (i: number): V3 => [.159 * Math.cos(i * Math.PI / 8), tap + .159 * Math.sin(i * Math.PI / 8), .16];
  s.tube(Array.from({ length: 17 }, (_, i) => at(i)), .018, RED, 6);
  for (let i = 1; i < 8; i += 4) s.tube([at(i), at(i + 8)], .013, RUST, 6);
}

/** The angle bolts to solid wall. Its eye coincides with the actual cap on
 * the swinging cord. The arms on the four old flights are much longer. */
function lampArm(s: Shape, reach: number): void {
  s.box([-.086, -.277, 0], [.086, .064, .037], RUST, { skip: 'z' });
  s.tube([[0, .037, .018], [0, .037, reach]], .024, JADE, 6);
  s.tube([[0, -.24, .028], [0, .037, Math.min(reach - .045, .74)]], .021, STEEL, 6);
  s.tube([[0, 0, reach], [0, .081, reach]], .032, DARK, 8, true);
  if (reach > 1) wire(s, [0, .431, 0], [0, .057, reach], .017, .008, STEEL);
}

/** A long handrail follows the actual pitch, on the solid side only. The tile
 * under it steps down with the flight. The plaster above stays upright. */
function stairWall(s: Shape, paint: Finish): void {
  const slope = (x: number) => -H * Math.max(0, Math.min(1, (x - 1.8) / 6));
  const ends = [-2.4, 1.8, 7.8, 10];
  for (let i = 1; i < ends.length; i++) {
    const x = ends[i - 1], X = ends[i], y = slope(x), Y = slope(X);
    const strip = (bot: number, top: number, z: number, colour: Paint) =>
      s.quad([x, y + bot, z], [X, Y + bot, z], [X, Y + top, z], [x, y + top, z], colour,
        { uv: [[x, y + bot], [X, Y + bot], [X, Y + top], [x, y + top]] });
    strip(-.28, 1.2, .004, paint.low);
    strip(1.17, 1.23, .009, paint.band);
    strip(1.227, 1.248, .008, CANVAS);
  }
  const rail: V3[] = [[-2.2, .89, 0], [-2.2, .89, .09], [-2.14, .89, .14],
    [1.08, .89, .14], [1.165, .89, .194], [1.57, .89, .194], [1.658, .89, .14], [1.8, .89, .14],
    [7.8, .89 - H, .14], [9.72, .89 - H, .14], [9.78, .89 - H, .09], [9.78, .89 - H, 0]];
  s.tube(rail, .038, RED_WOOD, 8);
  for (const x of [-2, -.64, .87, 1.74, 3.3, 4.75, 6.27, 7.87, 9.46]) {
    const y = slope(x) + .89;
    s.box([x - .056, y - .207, 0], [x + .056, y - .072, .027], JADE, { skip: 'z' });
    s.tube([[x, y - .157, .027], [x, y - .123, .12], [x, y, .14]], .023, STEEL, 6);
  }
  for (let i = 0; i < 12; i++) {
    const x = 2 + i * .5, y = -(i + 1) * H / 12;
    s.box([x, y - .05, 0], [x + .499, y + .21, .026], i === 4 || i === 9 ? RUB : TEA, { skip: 'zy' });
  }
  for (const [x, X, y] of [[-2.4, 2, 0], [8, 10, -H]])
    s.box([x, y - .05, 0], [X, y + .21, .026], TEA, { skip: 'zy' });

  s.at([-1.12, 1.83, 0], 0, () => meters(s, 4, 2));
  s.at([.54, 2.11, 0], 0, () => drying(s, 8, 2));
  s.at([1.38, -6.32, 0], 0, () => riser(s, 9.29, 7.92));
  s.at([3.12, 1.07, 0], 0, () => crane(s, INDIGO));
  s.at([8.96, -1.23, 0], 0, () => meters(s, 3, 0));
  for (const [x, y] of [[0, 2.9], [6, .6]]) s.at([x, y, 0], 0, () => lampArm(s, .3));
  // Supply the two lamp hooks. The drops between clips hint at the weight
  // of the line. The whole thing jolts with the wall.
  s.tube([[-1.42, 2.15, .038], [-1.42, 2.66, .038], [-1.31, 2.79, .038], [0, 2.79, .038]], .023, DARK, 6);
  for (const [x, y] of [[1.87, 2.78], [4.18, 1.57], [6, .6], [8.37, -.47]])
    s.box([x - .04, y - .065, 0], [x + .04, y + .067, .055], RUST, { skip: 'z' });
  const line: V3[] = [[0, 2.78, .035], [1.87, 2.78, .035], [4.18, 1.57, .035], [6, .6, .035], [8.37, -.47, .035], [8.64, -.91, .035]];
  for (let i = 1; i < line.length; i++) wire(s, line[i - 1], line[i], i === 5 ? .06 : .14, .018, BLACK);
  // Below the tread line, visible when the outer panels go.
  s.tube([[1.38, -4.01, .074], [3.17, -4.01, .074], [3.32, -4.18, .074], [9.59, -4.18, .074], [9.59, -4.18, 0]], .043, RUST, 8);
  for (const x of [2.55, 4.25, 6.09, 7.96, 9.13]) {
    const y = x < 3 ? -4.01 : -4.18;
    s.box([x - .043, y - .062, 0], [x + .043, y + .062, .127], JADE, { skip: 'z' });
  }
}

/** A fan behind a square grille above the washing. */
function exhaust(s: Shape): void {
  s.box([-.35, -.35, 0], [.35, .35, .049], JADE, { skip: 'z' });
  wheel(s, [0, 0, .053], .313, .018, STEEL, BLACK, 20);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * .5;
    const tip = (r: number, t: number): V3 => [r * Math.cos(a + t), r * Math.sin(a + t), .068];
    s.quad(tip(.04, 0), tip(.276, .12), tip(.273, .86), tip(.068, .59), STEEL);
  }
  wheel(s, [0, 0, .072], .073, .036, ZINC, RUST, 10);
  for (let i = -2; i <= 2; i++) s.box([-.344, i * .118 - .01, .09], [.344, i * .118 + .01, .11], DARK);
  for (const x of [-.335, .335]) s.box([x - .012, -.34, .044], [x + .012, .34, .106], STEEL);
}

/** A high light with its lower pane boarded in. */
function shutter(s: Shape, w: number, tone: Paint): void {
  s.box([-w, -.51, 0], [w, .49, .041], WOOD, { skip: 'z' });
  for (const side of [-1, 1]) {
    const x = side * w * .5;
    s.box([x - w * .5 + .039, -.46, .039], [x + w * .5 - .039, .45, .056], tone, { skip: 'z' });
    for (const y of [.03, .167, .304]) s.box([x - w * .5 + .04, y, .052], [x + w * .5 - .04, y + .093, .074], JADE, { skip: 'z' });
  }
  for (const y of [-.37, -.185]) s.box([.045 - w, y - .077, .054], [w - .033, y + .077, .066], y < -.3 ? WOOD : RED_WOOD);
  s.box([-w - .052, -.545, 0], [w + .052, -.481, .116], STEEL);
}

/** The west wall on the turn has no exit. The old painter used to dry his
 * spare panel here. */
function landing(s: Shape): void {
  s.box([-1.49, -.02, 0], [1.49, .21, .026], TEA, { skip: 'z' });
  s.at([-.79, 1.77, 0], 0, () => crane(s, LACQUER));
  s.at([.52, 1.83, 0], 0, () => shutter(s, .58, INDIGO));
  s.at([.52, 1.22, 0], 0, () => drying(s, 2, 2));
  s.box([-1.47, .56, 0], [-1.412, 2.95, .047], STEEL, { skip: 'z' });
  s.box([-1.47, 2.56, 0], [1.5, 2.61, .05], STEEL, { skip: 'z' });
  cabinet(s, -1.37, .56, .114, .16, JADE);
}

/** The low gallery is open on its east side. All the fitted things are on
 * the other side, including the long run back to the shared laundry. */
function gallery(s: Shape): void {
  s.box([-10, .018, 0], [10, .22, .025], INK, { skip: 'z' });
  s.box([-10, .219, 0], [10, .672, .018], TEA, { skip: 'z' });
  s.box([-10, .67, 0], [10, .71, .036], JADE, { skip: 'z' });
  s.tube([[-9.84, 2.21, 0], [-9.8, 2.21, .066], [9.8, 2.21, .066], [9.84, 2.21, 0]], .043, JADE, 8);
  for (let i = 0; i < 8; i++) {
    const x = 8.75 - i * 2.5;
    s.box([x + 1.12, .02, 0], [x + 1.207, 2.39, .052], i % 3 ? RUST : WOOD, { skip: 'z' });
    s.box([x + 1.087, 2.13, 0], [x + 1.24, 2.29, .129], STEEL, { skip: 'z' });
    const put = (dx: number, y: number, draw: () => void) => s.at([x + dx, y, 0], 0, draw);
    if (i === 0 || i === 4) {
      put(-.49, 1.79, () => exhaust(s));
      cabinet(s, x + .45, 1.38, .339, .56, i ? INDIGO : JADE);
      s.tube([[x + .33, 1.94, .043], [x + .33, 2.21, .043]], .022, STEEL, 6);
      put(-.52, 1.26, () => drying(s, i + 1, 1));
    } else if (i === 1 || i === 6) {
      put(.26, 1.63, () => shutter(s, .663, i === 1 ? BLACK : INDIGO));
      put(-.74, 1.31, () => crane(s, i === 1 ? LACQUER : JADE));
    } else if (i === 3 || i === 7) {
      put(-.38, 1.55, () => meters(s, 3, 1));
      cabinet(s, x + .63, 1.53, .298, .395, i === 3 ? JADE : RUST);
      wire(s, [x + .6, 1.916, .049], [x + 1.16, 2.08, .047], .156, .019, BLACK);
    } else if (i === 2) {
      put(.015, 2.017, () => coat(s, LACQUER));
    } else {
      put(0, 1.47, () => shutter(s, .917, BLACK));
      put(.19, 2.008, () => drying(s, i, 3, .114));
    }
  }
  // Returning face, seen under the board ends as the rooms shear clear.
  s.box([-10, .03, -.34], [10, .22, -.299], RUST, { skip: 'Z' });
  for (let x = -9.8; x < 10; x += 2.5)
    s.box([x, .13, -.365], [x + .108, 2.4, -.296], JADE, { skip: 'Z' });
}

/** The neighbours' rooms and all the ceiling services travel together. */
function above(s: Shape): void {
  // Below the hole he sees in the charge, before he turns into the gallery.
  s.at([13.1, 0, -1.9], -90, () => {
    s.box([-2.8, .017, 0], [2.91, .63, .033], INK, { skip: 'z' });
    s.at([-1.36, 1.59, 0], 0, () => shutter(s, .84, INDIGO));
    s.at([-.03, .02, 0], 0, () => riser(s, 2.93, 1.17));
    s.at([1.73, 1.776, 0], 0, () => exhaust(s));
    s.at([.79, 1.69, 0], 0, () => crane(s, LACQUER));
    s.at([2.21, 1.21, 0], 0, () => drying(s, 4, 2));
    s.tube([[-2.82, 2.55, 0], [-2.73, 2.55, .077], [2.63, 2.55, .077], [2.63, 0, .077]], .032, STEEL, 6);
  });
  s.at([11.34, 0, -4.7], 0, () => {
    s.at([.3, 1.37, 0], 0, () => meters(s, 5, 2));
    s.at([-.41, 2.61, 0], 0, () => drying(s, 3, 4));
    cabinet(s, -1.17, 1.38, .282, .37, JADE);
  });
  // A single riser per pair of doorways. The open bay's far side is lit by
  // the existing room. Hang the cloth alongside it, clear of the opening.
  for (const x of [-.4, 4.8]) {
    const top = x < 0 ? 6.82 : 9.21;
    s.at([x, -3.1, 1.05], 180, () => riser(s, top + 3.1, 4.3));
  }
  for (const [x, y, seed] of [[-2.65, 5.18, 1], [1.74, 2.21, 2], [2.61, 8.35, 4], [5.22, 5.01, 3], [6.86, -.88, 8]])
    s.at([x, y, 1.05], 180, () => drying(s, seed, 1));
  // The four unoccupied bays in shell.ts, one on each floor.
  for (const [x, y] of [[-1.7, -1.53], [.9, 1.57], [3.5, 4.67], [6.05, 7.77]]) {
    s.at([x, y, 1.05], 180, () => shutter(s, .526, BLACK));
  }
  for (const z of [4, 9, 14, 19]) {
    s.box([9.22, 2.537, z - .056], [10.56, 2.614, z + .056], JADE);
    s.tube([[10, 2.5, z], [10, 2.566, z]], .031, STEEL, 6, true);
    s.box([9.48, 2.519, z - .08], [9.616, 2.61, z + .08], RUST);
  }
  s.tube([[9.55, 2.856, 1.51], [9.55, 2.603, 1.63], [9.55, 2.603, 23.32], [9.55, 2.861, 23.48]], .032, DARK, 6);
  // Hangers and splice plates at the torn ends of the gallery joists.
  for (let i = 0; i < 6; i++) {
    const x = 8.1 + i * 1.2;
    for (const z of [1.21, 8.41, 15.61, 23.46]) {
      s.box([x - .12, 2.535, z], [x + .12, 2.577, z + .285], STEEL, { skip: 'Y' });
      for (const side of [-.121, .1]) s.box([x + side, 2.54, z], [x + side + .021, 2.86, z + .285], RUST);
    }
  }
}

/** Lok came back for his birds. Two empty cages, still hanging by his turn. */
function cages(s: Shape): void {
  for (const [x, y] of [[-2.06, 2.49], [-1.46, 2.26]]) {
    s.box([x - .084, y - .17, 0], [x + .084, y + .09, .053], WOOD, { skip: 'z' });
    s.tube([[x, y, .047], [x, y, .245], [x, y + .046, .25]], .015, BRASS, 6, true);
    s.at([x, y, .211], 19 * x, () => birdCage(s, { seed: Math.round(y * 10), bird: 'none' }));
  }
}

function oldHouse(s: Shape): void {
  for (let f = 0; f < 4; f++) {
    const y = -f * H;
    s.at([4, y + 2.2, 4.7], 180, () => lampArm(s, 3.15));
    const east = f % 2 === 0;
    s.at([east ? 10.71 : -2.91, y, 4.7], 180, () => {
      s.at([.465, 1.61, 0], 0, () => shutter(s, .696, f === 0 ? JADE : INDIGO));
      s.at([-.83, 1.566, 0], 0, () => f === 0 || f === 3 ? crane(s, LACQUER) : meters(s, 2, f - 1));
      s.at([.56, 2.13, 0], 0, () => drying(s, 3 + f, f === 3 ? 1 : 2, .112));
      s.box([-1.36, .038, 0], [1.45, .17, .031], WOOD, { skip: 'z' });
    });
    s.at([-4.6, y, 1.55], 90, () => {
      s.box([-3.12, 2.586, 0], [3.14, 2.689, .067], WOOD, { skip: 'z' });
      if (f === 3) {
        cages(s);
        s.at([2.05, 1.56, 0], 0, () => shutter(s, .586, JADE));
      } else {
        s.at([-1.7, 1.74, 0], 0, () => shutter(s, .75, BLACK));
        s.at([1.98, 1.79, 0], 0, () => drying(s, 2 + f, 3));
      }
      s.at([.022, 1.66, 0], 0, () => f === 3 ? meters(s, 2, 1) : exhaust(s));
    });
  }
  s.at([5.88, 2.285 - H, 4.7], 180, () => coat(s, INDIGO));
  s.at([2.85, 2.286 - 3 * H, 4.7], 180, () => coat(s, LACQUER));
  // The lid over the old stair and the masonry return around the turn.
  s.box([-4.63, 2.626, -1.215], [12.78, 2.832, -1.064], DARK);
  for (let x = -4; x < 12.8; x += 2.73)
    s.box([x, 2.66, -1.21], [x + .126, 2.81, 4.7], WOOD);
  for (const x of [-4.52, 1.91, 7.36, 12.64])
    s.at([x, -9.68, 4.7], 180, () => riser(s, 12.25, x < 0 ? 1.6 : 7.9));
  s.at([-4.6, -9.71, .48], 90, () => riser(s, 12.264, 4.49));
}

/** The bottom of the corridor hangs over him until the second drop.
 * Stay below the last floor and off the outside of the cutaway wall. */
function overhang(s: Shape): void {
  s.box([-6.99, 0, 0], [6.99, .077, .038], WOOD, { skip: 'z' });
  s.tube([[-6.83, 1.74, 0], [-6.83, 1.69, .04], [-6.83, .33, .04],
    [-6.75, .224, .04], [5.75, .224, .04], [5.82, .224, 0]], .028, STEEL, 6);
  for (let x = -6.67; x < 6; x += 1.54)
    s.box([x, .173, 0], [x + .045, .273, .078], RUST, { skip: 'z' });
  // The short bands of earlier paint are on the inner face alone.
  for (const [x, y, w] of [[-6.79, .64, .41], [-6.64, .87, .29], [-6.13, .65, .26], [-5.74, 1.76, .89], [-4.61, .78, .61]]) {
    const a = x + w;
    s.quad([x, y, .017], [a, y + .02, .017], [a, y + .18, .017], [x + .08, y + .211, .017], RUB);
    s.quad([x, y, .02], [a, y + .02, .02], [a - .086, y + .094, .037], [x + .024, y + .058, .056], CANVAS);
  }
}

export function underpass(s: Shape, section: string, paint: Finish): void {
  if (section === 'hall') s.at([0, -15, 1.9], 180, () => overhang(s));
  if (section === 'stair') {
    s.at([0, 0, -1.5], 0, () => stairWall(s, paint));
    s.at([-2.4, 0, 0], 90, () => landing(s));
  }
  if (section === 'upper') above(s);
  if (section === 'seam') s.at([7.6, 0, 11.5], 90, () => gallery(s));
  if (section === 'old') oldHouse(s);
}

/** The light rectangle below the broken stair is a roof across the court.
 * Its long edge carries a pair of header tanks, feeding the wash line. */
function tanks(s: Shape): void {
  const roof = .6, mount = roof + .43;
  for (const [z, y, skin] of [[6.84, 3.35, JADE], [10.23, 2.89, RUST]] as const) {
    for (const x of [16.77, 19.03]) for (const a of [-.827, .827]) {
      s.box([x - .263, roof - .018, z + a - .249], [x + .263, mount - .202, z + a + .249], RUB, { skip: 'yY' });
      s.box([x - .286, mount - .347, z + a - .29], [x + .286, mount - .255, z + a + .29], RUST);
    }
    s.box([16.32, mount - .21, z - 1.246], [19.52, mount, z + 1.246], INK, { top: STEEL });
    s.at([18.21, mount, z], 0, () => {
      const h = y - mount;
      turned(s, [0, 0, 0], [[.93, 0], [1.045, .16], [1.045, h - .18], [.877, h], [.323, h + .12], [0, h + .12]], skin, 14);
      for (const k of [.26, h * .56, h - .32])
        turned(s, [0, k, 0], [[1.041, 0], [1.074, .01], [1.074, .084], [1.041, .092]], STEEL, 14);
      s.box([-.3, h + .12, -.24], [.3, h + .18, .24], DARK);
      s.tube([[-1, .56, 0], [-1.318, .56, 0], [-1.437, .41, 0], [-1.437, 0, 0]], .086, RUST, 8);
      s.tube([[-.38, h, 0], [-.38, h + .38, 0], [-.521, h + .497, 0], [-.656, h + .497, 0]], .077, DARK, 7, true);
    });
  }
  s.tube([[18.21, 1.45, 7.794], [18.21, 1.45, 9.253]], .12, RUST, 8);
  for (const z of [8.08, 8.87]) s.tube([[18.21, 1.45, z], [18.21, 1.45, z + .092]], .178, STEEL, 8, true);
  // The wet articles hang away from the exit. Both views show the hems.
  s.tube([[18.21, 2.29, 11.13], [18.21, 2.29, 11.68], [18.21, 3.13, 11.89], [18.44, 3.34, 12.06],
    [19.25, 3.34, 13.51], [19.25, 3.34, 27.267]], .086, JADE, 7);
  s.box([19.032, 3.173, 27.259], [19.395, 3.46, 27.482], RUST);
  for (const z of [13.6, 18.2, 22.8]) {
    s.box([19.024, 0, z - .215], [19.481, .462, z + .215], INK, { top: STEEL });
    s.box([19.172, .456, z - .088], [19.337, 3.342, z + .088], JADE);
    s.box([19.033, 3.185, z - .078], [19.383, 3.46, z + .078], RUST);
    s.at([19.047, 3.228, z], -90, () => {
      const sag = .25;
      wire(s, [0, 0, 0], [4.6, 0, 0], sag, .021, DARK, 12);
      const length = z === 18.2 ? 1.67 : .86;
      for (const x of z > 20 ? [2.396] : [.7, 1.58, 3.778]) {
        const y = -sag * Math.sin(x * Math.PI / 4.6), width = x < 1 ? .35 : .58;
        hung(s, [x - width / 2, x + width / 2], y, length * (.68 + .08 * x), 0, x < 1 ? CANVAS : x < 2 ? LACQUER : INDIGO,
          { seed: z + x, deep: .046, flare: .09, folds: 3, fine: .69 });
        for (const side of [-1, 1]) s.box([x + side * width * .41 - .021, y - .078, -.025], [x + side * width * .41 + .021, y + .048, .024], BARE);
      }
    });
  }
}

/** The backing to the pocket, looked into across the running jump. On the far
 * wall a robe dries beside the wash rack. */
function washRoom(s: Shape, from: number, to: number, height: number, back: number): void {
  const w = to - from;
  s.at([to, height, back], 180, () => {
    s.box([0, 0, -.084], [w, 2.706, 0], WOOD);
    s.box([.078, .07, 0], [w - .078, .895, .034], INK, { skip: 'z' });
    s.box([.078, .896, 0], [w - .078, 2.57, .034], TEA, { skip: 'z' });
    for (const x of [0, 1.7, 3.22, w - .113]) s.box([x, .01, .01], [x + .113, 2.64, .106], RED_WOOD);
    s.at([.88, 1.67, .034], 0, () => shutter(s, .59, BLACK));
    s.at([2.522, 2.174, .034], 0, () => coat(s, INDIGO));
    s.at([4.15, 1.98, .034], 0, () => drying(s, 4, 2));
    // The deep stone sink under the shutter. The supply comes through the
    // splashback and the waste drops through the slab on the far side.
    s.box([.3, .56, .034], [1.49, .82, .689], TEA, { skip: 'z' });
    s.box([.37, .82, .077], [1.42, .826, .612], GREEN);
    for (const x of [.3, 1.42]) s.box([x, .82, .034], [x + .07, .88, .688], PORCELAIN);
    s.box([.37, .82, .612], [1.42, .885, .687], PORCELAIN);
    for (const x of [.494, 1.288])
      s.tube([[x, .055, .034], [x, .559, .552], [x, .559, .034]], .044, STEEL, 6);
    s.tube([[.8, .56, .352], [.8, .29, .352], [.8, .17, .133], [.8, 0, .133]], .062, JADE, 7);
    s.tube([[.89, 1, 0], [.89, 1, .264], [.89, .928, .264]], .029, BRASS, 8);
    s.tube([[.795, 1.047, .173], [.986, 1.047, .173]], .026, RED, 6, true);
    s.box([.02, 2.48, .03], [w - .02, 2.701, .344], BARE);
    // The low outer step and rail look out over the wash line.
    s.box([0, 0, 1.656], [w, .224, 2.23], STEEL, { top: INK, skip: 'y' });
    for (const x of [.481, 1.875, 3.237, 4.574]) {
      s.box([x - .049, .22, 2.059], [x + .049, 1.037, 2.159], STEEL);
      s.box([x - .11, .212, 2.01], [x + .11, .315, 2.21], RUST);
    }
    for (const y of [.67, 1.04]) s.tube([[.032, y, 2.113], [w, y, 2.113]], y > 1 ? .054 : .024, RED_WOOD, 7);
    hung(s, [3.68, 4.34], 1.075, .605, 2.178, CANVAS, { folds: 3, seed: 11 });
    for (const x of [3.73, 4.29]) s.box([x - .023, .966, 2.068], [x + .023, 1.108, 2.201], BARE);
  });
}

type East = typeof import('../../look/terrace/city').EAST;

/** Looking back from the second old flight. The service wing on the next
 * block has its own staircase, with a high light at each half landing. */
function west(s: Shape): void {
  const wing = FALLEN.find(([x, , z]) => x === -18.58 && z === -1.43);
  if (!wing) return;
  const [cx, cy, cz, length, height, depth, turn] = wing, roof = cy + 50 + height / 2;
  const cast = p('concrete-stained', [.85, .76, .63], { grime: .84 });
  const pane = plain([.29, .147, .04], { wet: .41 });
  const r = dice(611);
  s.at([cx, 0, cz], turn + 180, () => {
    const face = depth / 2, left = -length / 2;
    // Both walls face the opening. Use a darker upright at each corner.
    for (const x of [left, -1.73, 1.73, -left - .23])
      s.box([x, 0, face], [x + .22, roof, face + .086], cast, { skip: 'zy' });
    for (let y = 0, i = 0; y < roof - 2.9; y += 3, i++) {
      s.box([left - .15, y + .05, -face], [-left, y + .24, face + .15], cast, { skip: 'Xz' });
      s.at([0, y, face], 0, () => {
        for (const side of [-1, 1]) {
          const x = 4.29 * side, base = side < 0 ? .56 : 1.31, frame = i % 3 ? STEEL : JADE;
          s.box([x - 1.63, base, 0], [x + 1.63, base + 1.13, .04], i === 1 || i === 6 ? pane : BLACK, { skip: 'zxyXY' });
          s.box([x - 1.8, base - .134, 0], [x + 1.8, base, .15], frame, { skip: 'z' });
          for (const n of [-1, 0, 1]) {
            const u = x + 1.086 * n, roll = r();
            if (roll < .55) s.box([u - .54, base + (roll < .3 ? 0 : .64), .04], [u + .54, base + 1.136, .061],
              roll < .28 ? INK : TEA, { skip: 'zxyXY' });
            s.box([u + .477, base, 0], [u + .547, base + 1.153, .095], frame, { skip: 'zyY' });
          }
        }
        s.box([-.58, 1.09, .002], [.58, 1.92, .077], i % 4 ? JADE : RUST, { skip: 'z' });
        for (let j = 0; j < 3; j++)
          s.box([-.469, 1.19 + j * .202, .077], [.469, 1.288 + j * .202, .091], DARK, { skip: 'zxyXY' });
      });
      s.at([left, y, 0], -90, () => {
        s.box([-.68, .59, .002], [.68, 1.84, .05], i === 1 || i === 6 ? pane : BLACK, { skip: 'zxyXY' });
        s.box([-.75, .46, 0], [.75, .59, .14], STEEL, { skip: 'z' });
        s.box([-.046, .59, 0], [.046, 1.84, .1], cast, { skip: 'zyY' });
      });
    }
    s.at([-1.15, 0, face], 0, () => riser(s, roof, 1.46));
  });
  // Flared corners of the roof sheets catch the light. A ceramic channel
  // runs across the open end where the rinse water used to stand.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    const x = -30 + 4.27 * i, z = 6.2 + 6.748 * j;
    s.box([x, -.012, z], [x + 4.236, .003, z + 6.708], dye(cast, .36 + r() * .24), { skip: 'xyXZz', shift: r() });
    if (r() < .46) s.quad([x, .005, z], [x + .09, .005, z + .46], [x + 2.86, .005, z + .31], [x + 3.21, .005, z], INK);
  }
  for (let j = 0; j < 12; j++) {
    const z = 6.26 + j * 2.8;
    s.box([-15.93, .002, z], [-15.31, .005, z + 2.78], INK, { skip: 'xyXZz' });
    if (j % 3 === 1) {
      s.box([-15.86, .004, z], [-15.38, .006, z + .79], BLACK, { skip: 'xyXZz' });
      for (let k = 0; k < 5; k++)
        s.box([-15.86, .005, z + k * .16], [-15.38, .007, z + k * .16 + .091], STEEL, { skip: 'xyXZz' });
    }
  }
}

/** At the open side of the gallery the last row of apartments stands out
 * beyond the cliff. Carry them on narrow service towers, clear of the low
 * streets. The houses and the rock are both drawn 50 m up in this scene. */
function footings(s: Shape, east: East): void {
  const { x0, z0, step, nz, heights } = terrace.ground;
  const cast = p('concrete-boards', [.82, .72, .63], { grime: .8 });
  for (const [x, y, z, length, height, width, turn] of east) {
    const bottom = y - height / 2;
    const rock = heights[Math.round((x - x0) / step) * nz + Math.round((z - z0) / step)];
    if (rock === undefined || rock >= bottom) continue;
    const l = length / 2, w = width / 2, bed = rock - bottom - .3;
    s.at([x, bottom + 50, z], turn, () => {
      s.box([-l - .16, -.52, -w - .16], [l + .16, .025, w + .16], cast);
      s.box([-2.05, bed, -.34], [2.05, -.51, 2.7], cast, { skip: 'yY' });
      for (const sign of [-1, 1]) {
        const side = sign * 2.64;
        s.box([side - .64, bed, -.73], [side + .64, -.51, 3.23], INK, { skip: 'yY' });
        s.box([side - .58, -1.18, -w + .23], [side + .58, -.51, w - .23], cast);
        s.tube([[side, -1.16, .72 - w], [side, -5.43, -.54]], .46, STEEL, 6);
        s.tube([[side, -4.64, .49], [sign * (l - .57), -.42, .49]], .43, STEEL, 6);
      }
      for (let i = 0, h = -3; h > bed + 2; i++, h -= H) {
        s.box([-1.37, h, -.43], [1.53, h + 1.47, -.33], BLACK, { skip: 'xyXYZ' });
        if (i % 4 === 1)
          s.box([-3.49, h - .71, -.97], [3.49, h - .28, 3.41], i % 8 === 1 ? cast : RUST);
      }
    });
  }
}

/** The fixed brick pocket stays up after the rooms tear away. Brace it from
 * the other side of the court, above the timber pass (x 12.4–16, z 22–31).
 * These parts belong to the terrace itself. */
export function court(s: Shape, pocket: typeof import('./fall').POCKET, east: East): void {
  const r = dice(433), { at, deep, wide, tall } = pocket;
  tanks(s);
  footings(s, east);
  west(s);
  const wall = at.x + deep + .24, floor = at.y - .28, roof = at.y + tall + .3;
  const post = 19.44;
  const cast = p('concrete-cast', [.87, .84, .81], { grime: .77 });
  for (const side of [-1, 1]) {
    const z = at.z + side * (wide / 2 + .082);
    s.box([post - .19, 0, z - .19], [post + .19, roof, z + .19], cast);
    s.box([post - .38, 0, z - .38], [post + .38, 1.08, z + .38], INK);
    s.box([at.x + .04, floor - .252, z - .098], [post + .25, floor + .01, z + .098], JADE);
    for (const y of [floor - .29, floor - .046]) s.box([at.x + .01, y, z - .14], [post + .29, y + .046, z + .14], RUST);
    s.tube([[wall - .43, floor - .27, z], [post, floor - 3.3, z]], .135, STEEL, 6);
    for (let i = 0; i < 3; i++) {
      const x = wall + i * 1.73, y = floor - .28 - (x - wall + .43) * 3.03 / (post - wall + .43);
      s.box([x, y, z - .055], [x + .133, floor - .24, z + .055], STEEL);
    }
    // Deep red wood round the brickwork makes the old opening readable even
    // after the room behind the lamp is gone.
    s.box([at.x - .018, floor, z - .042], [wall + .026, roof, z + .042], RED_WOOD);
    s.box([at.x - .019, at.y, at.z + side * (pocket.door / 2 + .056) - .055],
      [at.x + .052, at.y + tall, at.z + side * (pocket.door / 2 + .056) + .055], RED_WOOD);
  }
  s.box([at.x - .026, at.y + tall, at.z - wide / 2], [at.x + .06, at.y + tall + .13, at.z + wide / 2], WOOD);
  s.box([wall - .03, floor, at.z - wide / 2 - .166], [post + .3, floor + .12, at.z + wide / 2 + .166], DARK);
  // One water stack. The street-side return continues through the lower
  // gallery and down to a tiled drain at the foot of the pier.
  s.at([post - .19, 0, at.z - wide / 2 - .08], -90, () => riser(s, roof - .11, 1.5));
  s.at([wall - .88, at.y + 1.41, at.z - wide / 2 - .24], 180, () => {
    shutter(s, .565, INDIGO);
    s.at([.16, -.664, 0], 0, () => drying(s, 5, 2));
  });
  s.box([wall - .06, roof - .06, at.z - 1.4], [post + .41, roof + .094, at.z + 1.4], cast);
  washRoom(s, wall, post, floor + .12, at.z + 1.028);
  for (const y of [2.95, 6.22, 9.4, 12.68])
    s.box([post - .21, y - .17, at.z - 1.29], [post + .21, y, at.z + 1.29], cast);
  // The drain drops round the rim. Every joint and patch is below the level
  // at which a shoe could visibly float above the current collision.
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
    const x = 7.18 + i * 4.56, z = 12.88 + j * 3.84;
    s.box([x, -.018, z], [x + 4.531, .003, z + 3.815],
      p(i % 2 ? 'concrete-boards' : 'paving-granite', [.63, .59, .54], { grime: .62 + .31 * r() }), { skip: 'y', shift: r() * 2 });
  }
  for (const x of [12.47, 15.92]) {
    s.box([x - .05, .004, 22.018], [x + .05, .024, 30.982], RUST, { skip: 'y' });
    for (let z = 22.14; z < 31; z += .735) s.box([x - .022, .023, z], [x + .022, .026, z + .062], ZINC, { skip: 'y' });
  }
  for (const z of [22.18, 28.62, 30.88])
    s.box([12.56, .004, z], [15.83, .025, z + .044], DARK, { skip: 'y' });
  for (let i = 0; i < 8; i++) {
    const x = 15.7 + i * 2.06;
    s.box([x, 0, 12.773], [x + 2.052, .597, 12.849], cast, { top: RUB, skip: 'zy' });
    s.box([x, -.015, 12.85], [x + 2.052, .005, 13.22], INK, { skip: 'y' });
  }
}
