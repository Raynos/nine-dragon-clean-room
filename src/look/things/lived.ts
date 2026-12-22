// What makes a small room somebody's own (rows L23a to L23c): everything the family owns, piled to the ceiling on shelves over the
// furniture, and the traces of the last hour: a bowl half eaten, slippers at the door, a child's drawing, a shirt over the stool, a
// month with its days crossed out, a shrine with a stick burning. Backs stand at z = 0 of a wall, fronts face +z.
import type { Shape, V3 } from '../parts/shape';
import { BRASS, CARD, CHINA, CLOTHS, DARK, INOX, PALE, PAPER, PLANK, PLASTICS, RED_WOOD, RUB, STEEL, WOOD, between, bowl, can, cloth, dye, dyed, least, p, painted, pick, plain, plastic, soft, turned, worn, type Dice, type RGB } from './make';
import { goods } from './home';
import { basket, carton, sheetOf } from './market';

const GILT = plain([.6, .4, .1], { metal: 1, wet: .6 }), LACQUER = painted([.36, .035, .02], { wet: .7 });
const inBox = (s: Shape, x: number, y: number, z: number, turn: number, draw: () => void): void => s.at([x, y, z], turn, draw);
/** a suitcase on its side, w by h by d */
function suitcase(s: Shape, r: Dice, w: number, h: number, d: number): void { const c = dyed(pick(r, [[.2, .1, .045], [.05, .08, .13], [.24, .05, .04], [.09, .13, .09], [.26, .2, .11]] as RGB[]), { wet: .25, grime: .7 }); worn(s, [-w / 2, 0, -d / 2], [w / 2, h, d / 2], c, dye(c, 1.7), .008); s.box([-w / 2, h * .48, d / 2], [w / 2, h * .53, d / 2 + .003], DARK, { skip: 'z' }); for (const x of [-.3, .3]) s.box([w * x - .02, h * .42, d / 2], [w * x + .02, h * .6, d / 2 + .009], RUB, { skip: 'z' }); if (h > .12) s.tube([[-.055, h * .55, d / 2], [-.045, h * .55, d / 2 + .03], [.045, h * .55, d / 2 + .03], [.055, h * .55, d / 2]], .008, DARK, 5); }
/** a biscuit tin or a paint tin */
const tin = (s: Shape, r: Dice, w: number, h: number, d: number): void => { const c = painted(pick(r, [[.34, .05, .04], [.05, .15, .22], [.32, .24, .06], [.06, .19, .11]] as RGB[]), { wet: .5, grime: .6 }); s.box([-w / 2, 0, -d / 2], [w / 2, h * .82, d / 2], c, { bevel: .012, skip: 'y' }); s.box([-w / 2 - .004, h * .82, -d / 2 - .004], [w / 2 + .004, h, d / 2 + .004], dye(c, 1.3), { bevel: .008 }); s.box([-w * .3, h * .2, d / 2], [w * .3, h * .65, d / 2 + .002], PAPER, { skip: 'z' }); };
/** Fills w by d from y0 up to y1 with what people keep: columns of boxes, cases, tins, baskets and bedding, none quite straight. The middle of its back foot is the origin. */
export function pile(s: Shape, r: Dice, w: number, d: number, y0: number, y1: number, taste = 'poor'): void {
  if (y1 - y0 < .1 || w < .2) return; if (least(s)) { for (let x = -w / 2; x < w / 2 - .1;) { const W = Math.min(w / 2 - x, between(r, .3, .5)), h = (y1 - y0) * between(r, .7, 1); s.box([x + .01, y0, .02], [x + W - .01, y0 + h, d], dyed(pick(r, CLOTHS).map((v) => v * .6) as unknown as RGB), { skip: 'yz' }); x += W; } return; }
  for (let x = -w / 2; x < w / 2 - .16;) {
    let W = Math.min(w / 2 - x, between(r, .32, .56)); if (w / 2 - x - W < .16) W = w / 2 - x; let y = y0; const to = y1 - r() * r() * (y1 - y0) * .5;
    for (let k = 0; k < 7 && y < to - .07; k++) {
      const q = r(), D = Math.min(d, .5) * between(r, .82, .97), room = to - y, wide = W * between(r, .86, .97); let h = 0; const turn = between(r, -3.5, 3.5) * Math.min(1, .5 / W);
      inBox(s, x + W / 2, y, d / 2 + between(r, -.01, .02), turn, () => {
        if (q < .3 || room < .12) { h = Math.min(room, between(r, .1, .2)); suitcase(s, r, wide, h, D); } else if (q < .55) { h = Math.min(room, between(r, .17, .32)); carton(s, { seed: Math.floor(r() * 1e4), size: [wide, h, D], shut: true }); } else if (q < .68) { h = Math.min(room, between(r, .12, .2)); tin(s, r, Math.min(wide, .34), h, Math.min(D, .3)); }
        else if (q < .84 && k) { h = Math.min(room, between(r, .15, .26)); soft(s, [0, 0, 0], [wide, h, D], dyed(pick(r, CLOTHS), { grime: .5 }), k, 12); for (const a of [-.22, .22]) s.tube([[wide * a, h * .02, D * .47], [wide * a, h * .55, D * .53], [wide * a, h * 1.005, D * .2]], .005, PALE, 3); } // a quilt tied up with string
        else if (taste !== 'company' && room > .34) { h = Math.min(room, .27); basket(s, { seed: Math.floor(r() * 1e4), size: Math.min(wide, D, .44), tall: h - .06, full: 'lid' }); h += .02; } else { h = Math.min(room, between(r, .06, .11)); for (let i = 0; i < 3; i++) s.box([-wide * .4, i * h / 3, -D * .42 + i * .008], [wide * .4 - i * .01, (i + 1) * h / 3 - .002, D * .42], i % 2 ? PAPER : CARD); }
      }); y += h + .002;
    }
    x += W;
  }
}
/** Boards on brackets over whatever stands at the wall, from height y0 to the ceiling, `deep` out: jars and books low, cases and bedding on top. Gives the boxes it fills. */
export function shelves(s: Shape, r: Dice, w: number, deep: number, y0: number, high: number, taste: string, /** fills the lowest board with what this house is known for */ odd?: (z: number, long: number, room: number) => void): [V3, V3][] {
  const board = dye(pick(r, [PLANK, WOOD, dyed([.24, .2, .15])]), between(r, .8, 1.3)), out: [V3, V3][] = [], up = high - y0, n = Math.max(1, Math.round(up / .46)), step = up / n;
  for (let i = 0; i < n; i++) { const y = y0 + i * step, D = deep * (i === n - 1 ? 1 : between(r, .8, 1)), sag = between(r, -.4, .4); inBox(s, 0, y, 0, 0, () => { s.at([0, 0, 0], 0, () => { s.box([-w / 2, -.024, 0], [w / 2, 0, D], board, { bevel: least(s) ? 0 : .004 }); if (!least(s)) for (const x of [-w * .36, w * .36]) { s.box([x - .012, -.03, .0], [x + .012, -.024, D * .9], STEEL); s.tube([[x, -.18, .006], [x, -.026, D * .75]], .007, STEEL, 4); } }); if (i === n - 1) pile(s, r, w - .03, D, .001, step - .05, taste); else if (i === 0 && odd && !least(s)) odd(D / 2, w - .06, step); else goods(s, r, -w / 2 + .03, w / 2 - .03, .001, .02, D - .02, step - .07, pick(r, ['mixed', 'jars', 'tins', 'books', 'mixed'] as const)); }); void sag; out.push([[-w / 2, y - .03, 0], [w / 2, y + step - .05, D]]); }
  return out;
}

/** jars of teeth, the dentist's: white in most, and gold in one */
export function teethJars(s: Shape, r: Dice, long: number, z: number): void {
  const n = Math.max(2, Math.floor(long / .15)), rich = Math.floor(r() * n); for (let i = 0; i < n; i++) { const x = -long / 2 + (i + .5) * long / n, h = between(r, .13, .2), q = i === rich; can(s, [x, 0, z], .052, h, plain(q ? [.2, .15, .05] : [.1, .15, .15], { wet: 1 }), 11); can(s, [x, h, z], .047, .022, q ? GILT : RUB, 11);
    const k = q ? 26 : 15; for (let j = 0; j < k; j++) { const a = r() * 6.283, y = .015 + r() * h * (q ? .8 : .5); s.box([x + Math.sin(a) * .05 - .007, y, z + Math.cos(a) * .05 - .006], [x + Math.sin(a) * .05 + .007, y + .017, z + Math.cos(a) * .05 + .008], q ? plain([.85, .5, .1], { metal: 1, wet: .7, glow: .03 }) : plain([.62, .58, .46])); } }
}

// ---- the traces of people
/** a bowl set for somebody who does not come: clean, full to the rim, the sticks side by side on their rest. Its front is +z. .3 wide */
export function keptBowl(s: Shape): void {
  bowl(s, [0, 0, 0], .082, .066, CHINA, CHINA, least(s) ? 7 : 18); if (least(s)) return; turned(s, [0, .052, 0], [[.074, 0], [0, .002]], plain([.36, .23, .09], { wet: 1 }), 16);
  // noodles combed into one fold, as one does it for a guest, two greens and half an egg
  for (let i = 0; i < 9; i++) { const x = -.04 + i * .0085, w = Math.sqrt(Math.max(0, .064 ** 2 - x * x)); s.tube([[x, .05, -w * .8], [x * .9, .061, -w * .2], [x * .92, .061, w * .3], [x, .05, w * .8]], .0034, plain([.68, .55, .3], { wet: .6 }), 4); }
  for (const z of [-.02, .012]) soft(s, [.047, .056, z], [.02, .006, .013], plain([.1, .26, .05], { wet: .5 }), 3, 6); turned(s, [-.044, .056, .022], [[.018, 0], [.017, .006], [0, .008]], CHINA, 10); turned(s, [-.044, .0645, .022], [[.009, 0], [0, .003]], plain([.6, .28, .03], { wet: .5 }), 8);
  s.box([.108, 0, .034], [.142, .012, .05], CHINA, { bevel: .003, skip: 'y' }); for (const x of [.12, .13]) s.tube([[x, .015, .055], [x, .011, -.11]], .0032, RED_WOOD, 5, true);
}
/** the top of a card table, hung on the wall as it is while they sweep, with every tile still on it: they are glued. .8 wide and high, its back at z = 0, its foot at y = 0 */
export function gluedTop(s: Shape, r: Dice): void {
  const w = .4, felt = p('plaster-teal', [.12, .55, .3], { grime: .25 }), ivory = plain([.62, .58, .46], { wet: .6 }), back = plain([.03, .22, .1], { wet: .6 }), glue = plain([.5, .27, .05], { wet: 1 });
  s.box([-w + .05, .05, .004], [w - .05, w * 2 - .05, .036], felt, { skip: 'z' }); for (const a of [0, w * 2 - .055]) { s.box([-w, a, .002], [w, a + .055, .05], WOOD, { bevel: .005 }); s.box([-w + a, .055, .002], [-w + a + .055, w * 2 - .055, .05], WOOD, { bevel: .005 }); }
  if (least(s)) return; for (const x of [-.2, .2]) { s.tube([[x, w * 2 - .01, .02], [x * .1, w * 2 + .16, .012]], .004, plain([.3, .22, .12]), 3); } s.box([-.03, w * 2 + .15, 0], [.03, w * 2 + .175, .03], STEEL);
  /** one tile that stands out of the board, in its bead of glue, which ran down before it was hard */
  const tile = (x: number, y: number, a: number, b: number, up: number): void => { s.box([x - a - .004, y - b - .005, .036], [x + a + .004, y + b + .003, .0385], glue, { skip: 'z' }); s.box([x - a, y - b, .037], [x + a, y + b, .037 + up * .4], back, { skip: 'z' }); s.box([x - a, y - b, .037 + up * .4], [x + a, y + b, .037 + up], ivory, { skip: 'z' }); if (r() < .3) { const L = between(r, .015, .05), X = x + between(r, -a, a) * .7; s.tube([[X, y - b, .039], [X, y - b - L, .039]], .0022, glue, 4); s.box([X - .003, y - b - L - .006, .037], [X + .003, y - b - L, .043], glue, { bevel: .002 }); } };
  for (let q = 0; q < 4; q++) for (let i = 0; i < 13; i++) { const v = -.222 + i * .037, gone = q === 2 && i === 8, [x, y] = q === 0 ? [v, w - .265] : q === 1 ? [.265, w + v] : q === 2 ? [v, w + .265] : [-.265, w + v], [a, b] = q % 2 ? [.0125, .017] : [.017, .0125]; if (gone) { s.box([x - .02, y - .016, .036], [x + .02, y + .016, .0375], glue, { skip: 'z' }); continue; } tile(x!, y!, a!, b!, .046); }
  for (let i = 0; i < 14; i++) tile(between(r, -.17, .17), w + between(r, -.17, .17), i % 2 ? .017 : .0125, i % 2 ? .0125 : .017, .02);
  // a teacup that somebody glued down with the rest, out of the board like a peg
  s.tube([[.08, w - .06, .037], [.08, w - .06, .085]], .03, CHINA, 12, true);
}
/** the one umbrella of oiled silk: it hangs by its tip, a third open, and the lamp comes through it. From a hook at the origin, .86 down */
export function silkUmbrella(s: Shape): void {
  const silk = plain([.8, .27, .02], { wet: 1, glow: .1 }), n = 8, rim = .25, top = -.07, foot = -.53, far = least(s) > 0;
  const at = (a: number, v: number, slack = .13): V3 => { const q = (rim * Math.sin(v * 1.35) ** .8) * (1 - slack * Math.abs(Math.sin(a * n / 2)) * v), y = top + (foot - top) * v ** 1.15 + Math.abs(Math.sin(a * n / 2)) * .035 * v ** 6; return [Math.cos(a) * q, y, Math.sin(a) * q]; };
  s.tube([[0, 0, 0], [0, -.86, 0]], .007, WOOD, far ? 3 : 6); cloth(s, (u, v) => at(-u * 6.2832, 1 - v), far ? n : n * 4, far ? 2 : 6, silk, {}); if (far) return;
  turned(s, [0, top - .012, 0], [[.02, 0], [.012, .03], [0, .036]], BRASS, 8); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, line = [0.04, .3, .6, .85, 1.03].map((v) => at(a, v, 0)); s.tube(line.map(([x, y, z]) => [x * .985, y - .003, z * .985] as V3), .0035, PALE, 4); const [x, y, z] = at(a, .55, 0); s.tube([[x * .96, y, z * .96], [0, foot + .02, 0]], .0028, PALE, 3); }
  s.tube([[0, -.76, 0], [0, -.86, 0]], .014, RED_WOOD, 8, true); s.box([-.014, foot + .005, -.014], [.014, foot + .035, .014], WOOD, { bevel: .004 });
}
/** a bowl somebody has just left, with noodles in it, the sticks laid across and tea beside it. .34 wide */
export function halfEaten(s: Shape, r: Dice): void {
  bowl(s, [0, 0, 0], .078, .062, CHINA, CHINA, least(s) ? 7 : 16); if (least(s)) return; turned(s, [0, .036, 0], [[.062, 0], [0, .003]], plain([.3, .17, .06], { wet: 1 }), 14);
  for (let i = 0; i < 9; i++) { const a = r() * 6.283, q = between(r, .015, .045); s.tube([[Math.cos(a) * q, .036, Math.sin(a) * q], [Math.cos(a + .9) * q * .8, .044, Math.sin(a + .9) * q * .8], [Math.cos(a + 1.9) * q, .037, Math.sin(a + 1.9) * q]], .003, plain([.62, .5, .28], { wet: .6 }), 3); } soft(s, [.022, .034, -.018], [.034, .014, .028], plain([.1, .24, .05], { wet: .4 }), 3, 6);
  for (const q of [0, .014]) s.tube([[-.13, .067 - q * .2, .02 + q], [.115, .069, -.015 + q * 2.2]], .0032, RED_WOOD, 4, true); turned(s, [.155, 0, .05], [[.024, 0], [.032, .06], [.029, .06], [.024, .038], [0, .038]], CHINA, 11, { paints: [CHINA, CHINA, CHINA, plain([.22, .13, .03], { wet: 1 })] }); for (const [x, z] of [[-.1, .09], [-.085, .1]] as const) soft(s, [x, 0, z], [.02, .006, .012], plain([.4, .33, .2]), 1, 5);
}
/** a pair of house slippers, toes to the wall, one a little crooked */
export function slippers(s: Shape, r: Dice): void { const c = pick(r, [[.34, .05, .07], [.05, .12, .3], [.06, .22, .16], [.4, .3, .1]] as RGB[]); if (least(s)) return; for (const e of [-1, 1]) inBox(s, e * .062, 0, e > 0 ? .02 : -.01, e * 4 + (e > 0 ? between(r, 4, 20) : 180), () => { const f = e > 0 ? 1 : -1; soft(s, [0, 0, 0], [.092, .02, .25], plastic(c), 1, 11, 3); cloth(s, (u, v) => [(u - .5) * .1, .014 + Math.sin(u * 3.14) * .042, (v * .085 - .095) * f], 6, 2, dyed(c, { grime: .3 })); }); }
/** A child's drawing pinned to the wall: a sun, a house, four people hand in hand, one of them crossed out or drawn without a face. .3 by .22 */
export function drawing(s: Shape, r: Dice): void {
  s.box([-.155, 0, 0], [.155, .225, .003], plain([.6, .56, .45]), { skip: 'z' }); if (least(s)) return; const z = .0042, line = (pts: readonly (readonly [number, number])[], c: RGB, t = .0032): void => s.tube(pts.map(([x, y]) => [x, y, z] as V3), t, plain(c), 3), red: RGB = [.5, .05, .03], blue: RGB = [.05, .12, .45], green: RGB = [.06, .3, .07], black: RGB = [.05, .05, .06];
  line(Array.from({ length: 10 }, (_, i) => [.105 + Math.cos(i / 9 * 6.3) * .024, .18 + Math.sin(i / 9 * 6.3) * .024]), [.65, .32, .02], .005); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; line([[.105 + Math.cos(a) * .032, .18 + Math.sin(a) * .032], [.105 + Math.cos(a) * .046, .18 + Math.sin(a) * .046]], [.65, .32, .02]); }
  for (let i = 0; i < 4; i++) line([[-.13, .06 + i * .038], [-.05, .06 + i * .038], [-.05, .098 + i * .038], [-.13, .098 + i * .038], [-.13, .06 + i * .038]], i % 2 ? blue : red); line([[-.145, .02], [-.05, .028], [.05, .02], [.145, .026]], green, .006);
  for (let i = 0; i < 4; i++) { const x = -.02 + i * .042, h = [.105, .095, .06, .05][i]!, c = [blue, red, green, [.4, .1, .4] as RGB][i]!; line([[x - .008, .024], [x, h * .55], [x + .008, .024]], c); line([[x, h * .55], [x, h]], c, .005); line([[x - .021, h * .72], [x + .021, h * .72]], c); line(Array.from({ length: 7 }, (_, k) => [x + Math.cos(k / 6 * 6.3) * .01, h + .012 + Math.sin(k / 6 * 6.3) * .011]), black); }
  if (r() < .5) { line([[.093, .02], [.12, .085]], red, .004); line([[.12, .02], [.093, .085]], red, .004); } for (const x of [-.14, .14]) turned(s, [x, .212, .003], [[.006, 0], [0, .006]], plain(red), 6);
}
/** This month, with the days that are gone crossed out in red and one day ringed. .34 by .46 */
export function month(s: Shape, r: Dice, day = 4 + Math.floor(r() * 20)): void {
  s.box([-.17, 0, 0], [.17, .46, .006], plain([.62, .58, .48]), { skip: 'z' }); s.box([-.17, .3, .006], [.17, .46, .008], pick(r, [LACQUER, dyed([.05, .14, .2]), dyed([.3, .2, .05])]), { skip: 'z' }); if (least(s)) return; turned(s, [.0, .33, .008], [[.05, 0], [0, .002]], GILT, 9); s.box([-.12, .36, .008], [.12, .43, .0095], plain([.6, .42, .12]), { skip: 'z' });
  for (let i = 0; i < 31; i++) { const x = -.135 + (i % 7) * .045, y = .25 - Math.floor(i / 7) * .052; s.box([x - .007, y - .011, .006], [x + .007, y + .011, .0072], i % 7 === 6 ? plain([.45, .05, .04]) : DARK, { skip: 'z' }); if (i < day) for (const e of [-1, 1]) s.tube([[x - .016, y - .018 * e, .009], [x + .016, y + .018 * e, .009]], .0022, plain([.55, .03, .02]), 3); if (i === day + 3) s.tube(Array.from({ length: 9 }, (_, k) => [x + Math.cos(k / 8 * 6.3) * .02, y + Math.sin(k / 8 * 6.3) * .022, .009] as V3), .0024, plain([.05, .1, .45]), 3); }
}
/** A small shrine on the wall with a red lamp and three sticks, one of them burning: its smoke has blackened the wall over it. .4 by .5 */
export function burningShrine(s: Shape, r: Dice): void {
  s.box([-.2, 0, 0], [.2, .022, .24], RED_WOOD, { bevel: .004 }); for (const x of [-.2, .184]) s.box([x, .022, 0], [x + .016, .4, .17], LACQUER); s.box([-.184, .022, 0], [.184, .4, .012], plain([.5, .07, .02], { glow: .05 })); s.box([-.215, .4, 0], [.215, .428, .2], RED_WOOD, { bevel: .004 }); s.box([-.13, .43, .1], [.13, .5, .115], GILT, { bevel: .004 });
  s.box([-.09, .43, .001], [.1, .95, .002], dyed([.05, .045, .04], { grime: 1 }), { skip: 'zyY' }); turned(s, [0, .022, .07], [[.045, 0], [.055, .08], [.032, .14], [.037, .17], [.01, .22]], GILT, 10); can(s, [0, .022, .185], .034, .045, INOX, 11);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * .013; s.tube([[x * .6, .05, .185], [x * 1.8, .175 - (i === 1 ? 0 : .03), .19]], .0022, dyed([.3, .1, .05]), 3); s.box([x * 1.8 - .003, .173 - (i === 1 ? 0 : .03), .187], [x * 1.8 + .003, .182 - (i === 1 ? 0 : .03), .193], plain([1, .3, .06], { glow: .9 })); }
  for (const e of [-1, 1]) { can(s, [e * .13, .022, .15], .013, .07, LACQUER, 7); turned(s, [e * .13, .092, .15], [[.01, 0], [.013, .012], [0, .034]], plain([1, .22, .05], { glow: .8 }), 7); } for (let i = 0; i < 3; i++) turned(s, [-.09 + i * .028 + (i > 1 ? -.042 : 0), .022 + (i > 1 ? .028 : 0), .13], [[.012, 0], [.018, .015], [0, .032]], plain([.62, .24, .02]), 7);
  s.lamp({ at: [0, .2, .34], colour: [1, .16, .05], power: 7, reach: 3, kind: 'lamp' }); void r;
}
/** A shirt thrown over something `w` wide and `d` deep whose top is at y */
export function thrown(s: Shape, r: Dice, w: number, d: number, y: number): void { const c = dyed(pick(r, CLOTHS)), W = w * .82, L = d + .34; if (least(s)) return; cloth(s, (u, v) => { const t = (v - .5) * L, over = Math.max(0, Math.abs(t) - d / 2), x = (u - .5) * W * (1 + (v > .8 ? .35 : 0)); return [x + Math.sin(v * 7) * .012, y + .012 - over * .97 + Math.sin(u * 14 + v * 3) * .006 * (1 + over * 5), Math.sign(t) * Math.min(Math.abs(t), d / 2 + .016) + Math.sin(u * 11) * over * .1]; }, 10, 12, c, {}); }
/** What is written up on a wall in chalk: strokes in fives. Who is owed, or how long somebody has waited */
export function tally(s: Shape, r: Dice): void { if (least(s)) return; const c = plain([.55, .53, .47]); for (let k = 0; k < 3; k++) for (let j = 0, m = 2 + Math.floor(r() * 3); j < m; j++) { const x = -.25 + j * .15, y = k * .13; for (let i = 0; i < 4; i++) s.box([x + i * .024, y, 0], [x + i * .024 + .005, y + .085 + r() * .01, .0015], c, { skip: 'z' }); s.tube([[x - .014, y + .015, .002], [x + .09, y + .07, .002]], .003, c, 3); } }

/** Steamed glass with the street's light behind it: no picture, only soft spots of colour, runs where drops went down, and a clear place somebody wiped. w by h, its lower left corner the origin. */
export function steamed(s: Shape, r: Dice, w: number, h: number): RGB {
  const spots = Array.from({ length: 5 }, () => ({ x: r() * w, y: between(r, .1, .8) * h, q: between(r, .14, .34), c: pick(r, [[1, .16, .34], [1, .5, .16], [.12, .9, .72], [1, .66, .3], [.4, .62, 1]] as RGB[]), k: between(r, .4, 1) })), hand = { x: between(r, .3, .7) * w, y: between(r, .35, .6) * h }, runs = Array.from({ length: 5 }, () => [r() * w, between(r, .2, .8) * h] as const);
  const at = (u: number, v: number): RGB => { const x = u * w, y = v * h, c = [.05 + v * .035, .075 + v * .05, .1 + v * .065]; for (const q of spots) { const g = Math.exp(-((x - q.x) ** 2 + (y - q.y) ** 2) / (q.q * q.q)) * q.k; for (let i = 0; i < 3; i++) c[i]! += q.c[i]! * g * .75; } const wipe = Math.hypot((x - hand.x) * .8, y - hand.y) < .13 ? .35 : 1, run = runs.some(([X, Y]) => Math.abs(x - X) < .018 && y < Y) ? .5 : 1; return c.map((q) => q * wipe * run) as unknown as RGB; };
  const n = least(s) ? 6 : Math.max(10, Math.round(w / .05)), m = least(s) ? 6 : Math.max(10, Math.round(h / .06)); sheetOf(s, (u, v) => [u * w, v * h, 0], n, m, (u, v) => plain(at(u, v), { glow: .11, wet: .6 }), { one: true });
  const all = spots.reduce((a, q) => a.map((v, i) => v + q.c[i]! * q.k) as unknown as RGB, [.3, .35, .4] as RGB), top = Math.max(...all); return all.map((v) => v / top) as unknown as RGB;
}
