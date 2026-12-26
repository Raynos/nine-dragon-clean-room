// What eighty years have hung on the walls above the shops: window cages, roofs of tin, washing, plants, balconies, air boxes,
// tanks and aerials. Each draws at a wall at z = 0, facing +z, and looks different for every `seed`. `far` is the cheap one, for
// 40 m and beyond: under 150 triangles, the same place, size and colours. Near ones stay under 1,500. The test holds both.
import type { Green } from '../green/green';
import { fewer } from './fewer';
import type { Paint, Shape, V3 } from '../parts/shape';
import { CARD, CLOTHS, DARK, INOX, PLANK, PLASTICS, RUB, STEEL, ZINC, between, can, cloth, dye, hung, least, p, painted, pick, plain, plastic, dyed, turned, wire, type Dice, type RGB } from '../things/make';
import { dice } from '../stand/street';

export interface Hang { seed: number; far?: boolean; /** where a creeper's leaves go. Left out, it is flat ones in the shape itself, for walls seen from across a street */ leaves?: Green }
const rust = (r: Dice): Paint => p('metal-flaking', pick(r, [[.9, .75, .65], [.7, .75, .75], [1.1, .8, .6], [.55, .62, .6]] as RGB[]), { wet: .7, grime: .6 });
const tin = (r: Dice): Paint => p(pick(r, ['roof-tin', 'metal-sheet', 'metal-sheet']), pick(r, [[.85, .95, 1.05], [.75, .7, .65], [.6, .72, .7], [1.1, .95, .85]] as RGB[]), { wet: 1, grime: .8 });
/** washed-out shirts, sheets and work clothes: most of them pale, as on the approved picture */
const linen = (r: Dice): Paint => r() < .5 ? dyed(pick(r, [[.4, .39, .35], [.33, .34, .35], [.38, .33, .26]] as RGB[]), { grime: .25, wet: .4 }) : dyed(pick(r, CLOTHS).map((v) => v * .75) as unknown as RGB, { grime: .3, wet: .4 });
/** a bar that costs six triangles near, and two far away, where only its face shows */
const bar = (s: Shape, a: V3, b: V3, t: number, paint: Paint, far?: boolean): void => { if (!far) { s.tube([a, b], t, paint, 3); return; } const up = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) + Math.abs(b[2] - a[2]), k = t * 1.7; if (up) s.quad([a[0] - k, a[1], a[2]], [a[0] + k, a[1], a[2]], [b[0] + k, b[1], b[2]], [b[0] - k, b[1], b[2]], paint); else s.quad([a[0], a[1] - k, a[2]], [b[0], b[1] - k, b[2]], [b[0], b[1] + k, b[2]], [a[0], a[1] + k, a[2]], paint); };
/** a sheet of tin from a high edge to a low one, seen from above and below, with a bent corner and a brick on it */
function sheet(s: Shape, wide: number, out: number, drop: number, paint: Paint, r: Dice, far?: boolean): void {
  const n = far ? 1 : Math.max(1, Math.round(wide / .85)), w = wide / n;
  for (let i = 0; i < n; i++) {
    const x0 = -wide / 2 + i * w - (i ? .03 : 0), x1 = -wide / 2 + (i + 1) * w + .03, o = out + (far ? 0 : between(r, -.07, .07)), lift = i * .004, c = far ? paint : dye(paint, between(r, .75, 1.2)), sink = far ? 0 : between(r, 0, .05), a: V3 = [x0, -drop + lift - sink, o], b: V3 = [x1, -drop + lift, o], d: V3 = [x0, lift, 0], e: V3 = [x1, lift, 0];
    s.quad(a, b, e, d, c, { top: 9, base: 9 }); s.quad([b[0], b[1] - .012, b[2]], [a[0], a[1] - .012, a[2]], [d[0], d[1] - .012, d[2]], [e[0], e[1] - .012, e[2]], dye(c, .5), { top: 9, base: 9 }); s.quad([a[0], a[1] - .035, a[2]], [b[0], b[1] - .035, b[2]], b, a, c);
  }
}
const SOIL = plain([.035, .024, .016], { wet: .35, grime: .3 }), GREENS = [[.022, .085, .022], [.06, .13, .03]] as const, YELLOW = [.2, .16, .035] as const;
/** The near plant, from one bent leaf: broad leaves that stand and lean over, long blades, or strings that hang down over the pot's edge. Two greens and now and then a yellowed leaf. 115 triangles with its pot, on a phone 99 (it had 103) */
function grows(s: Shape, own: Dice, at: V3, size: number, first: number, n: number): void {
  const kind = Math.min(2, Math.floor(own() * 3)), tall = between(own, .85, 1.15), young = own() < .5 ? 0 : 1;
  const [long, wide, up, drop] = ([[.95, .2, 1.25, .55], [1.45, .06, 1.7, .75], [1.15, .1, .5, 1.75]] as const)[kind]!;
  for (let i = 0; i < n; i++) {
    const a = first + i * 2.4 + between(own, -.3, .3), inner = 1 - i / n, l = size * long * tall * between(own, .7, 1.1), rise = up * (.7 + .6 * inner), out = 1 - .45 * inner, w = size * wide * between(own, .75, 1.15), c = Math.cos(a), q = Math.sin(a), g = own() < .07 ? YELLOW : GREENS[(i + young) % 3 ? 0 : 1]!, k = between(own, .75, 1.3), paint = plain([g[0] * k, g[1] * k, g[2] * k], { wet: .5 });
    // (along the leaf: 0 in the soil, 1 at its tip; it rises, bends, and hangs by its own weight)
    const mid = (v: number): V3 => { const o = size * .06 + l * v * out * .8; return [at[0] + c * o, at[1] + size * .52 + l * (rise * v - drop * v * v) * .8, at[2] + q * o]; }, p0 = mid(0), p1 = mid(.42), p2 = mid(.76), p3 = mid(1), slope = Math.hypot(p2[0] - p1[0], p2[2] - p1[2]) || 1e-3, steep = (p2[1] - p1[1]) / slope, m = Math.hypot(1, steep);
    for (const side of [1, -1]) {
      const nn: V3 = [-c * steep / m * side, side / m, -q * steep / m * side], pt = (o: V3, e: number, v: number): number => s.point([o[0] - q * e * w, o[1], o[2] + c * e * w], nn, e * w, v * l, paint), ids = [pt(p0, -.25, 0), pt(p0, .25, 0), pt(p1, -1, .42), pt(p1, 1, .42), pt(p2, -.8, .76), pt(p2, .8, .76), pt(p3, 0, 1)] as const;
      const tri = (x: number, y: number, z: number): void => { if (side > 0) s.tri(ids[x]!, ids[y]!, ids[z]!); else s.tri(ids[x]!, ids[z]!, ids[y]!); }; tri(0, 3, 2); tri(2, 3, 5); tri(2, 5, 4); tri(4, 5, 6);
    }
  }
}
function pot(s: Shape, r: Dice, at: V3, size: number, far?: boolean): void {
  const paint = far ? null : pick(r, [p('tile-brown', [1.3, .8, .6]), plastic(pick(r, PLASTICS)), painted([.4, .38, .3])]);
  if (paint) turned(s, at, [[size * .3, 0], [size * .42, size * .6], [size * .34, size * .6], [0, size * .5]], paint, 7, { paints: [paint, paint, SOIL] });
  // (the plain one still throws every die it threw: far and near hang the same things in the same places)
  if (!far && !least(s)) { const bush = r() < .5, hue = r(); let first = 0; for (let i = 0; i < 17; i++) { const a = r(); if (!i) first = a * 6.283; r(); if (!bush) r(); r(); r(); } grows(s, dice(Math.floor(hue * 99991) + 17), at, size, first, fewer.phone ? 8 : 10); return; }
  const n = far ? 4 : 17, bush = r() < .5, hue = r() * .03; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), k = far ? .7 : (i + 1) / n, l = size * (bush ? between(r, .2, .7) : between(r, .5, 1.25)), h = size * (bush ? .3 + k * 1.25 : between(r, .6, 1.6)), w = size * (far ? .3 : bush ? .12 : .06), c = Math.cos(a), q = Math.sin(a), g = plain([.02 + hue + r() * .02, .07 + r() * .07, .02], { wet: .5 }), y = at[1] + size * (bush && !far ? .25 + k * .9 : .5), from = bush && !far ? .35 : 0, m: V3 = [at[0] + c * l * (.5 + from / 2), y + (bush ? size * .12 : h * .8), at[2] + q * l * (.5 + from / 2)], e: V3 = [at[0] + c * l, y + (bush ? 0 : h * .6), at[2] + q * l], f: V3 = [at[0] + c * l * from, y, at[2] + q * l * from], u: V3 = [m[0] - q * w, m[1], m[2] + c * w], v: V3 = [m[0] + q * w, m[1], m[2] - c * w]; s.quad(f, v, e, u, g); s.quad(f, u, e, v, g); }
}
/** what a household keeps in boxes, near by: a fruit crate of three slats a side between two posts, dark between them. 50 triangles. `lo` and `hi` as a box has them (from a room one looks at its back through the window) */
function crate(s: Shape, lo: V3, hi: V3, own: Dice): void {
  const h = hi[1] - lo[1], e = .012, wood = dye(p('wood-dark', [1.9, 1.35, .85], { grime: .55, wet: .25 }), between(own, .75, 1.25)), dark = dye(wood, .22);
  s.box([lo[0] + e, lo[1], lo[2] + e], [hi[0] - e, hi[1] - h * .06, hi[2] - e], dark, { skip: 'y' });
  for (let i = 0; i < 3; i++) { const y0 = lo[1] + h * (i / 3 + .03), y1 = lo[1] + h * ((i + 1) / 3 - .03), c = dye(wood, between(own, .8, 1.15)); s.box([lo[0], y0, lo[2]], [hi[0], y1, hi[2]], c, { skip: 'yY' }); }
  for (const x of [lo[0] - .004, hi[0] - .036]) s.box([x, lo[1], hi[2] - .034], [x + .04, hi[1], hi[2] + .01], dye(wood, 1.1), { skip: 'yz' });
}
/** a water butt: a little belly, a rolled rim, the water in it. 56 triangles */
function butt(s: Shape, at: V3, radius: number, high: number, paint: Paint): void {
  turned(s, at, [[radius * .84, 0], [radius, high * .48], [radius * .9, high], [radius * .8, high], [0, high * .88]], paint, 8, { paints: [paint, dye(paint, 1.06), dye(paint, 1.4), plain([.02, .035, .04], { wet: 1 })] });
}
/** the same with painted leaves on stems, that move in the wind: near the lens the plain ones were black squares */
function strands(g: Green, r: Dice, x0: number, x1: number, y: number, z: number, long: number): void {
  const n = Math.max(2, Math.round((x1 - x0) * 5)), kind = pick(r, ['pothos', 'small', 'heart', 'ivy'] as const);
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (i + r()) / n, l = long * (.25 + r() * r() * .75), wave = r() * 6, beat = r(), at = (t: number): V3 => [x + Math.sin(t * 4 + wave) * .03, y + .02 - t * l, z + .03 + Math.sin(t * 3 + wave * 2) * .015];
    g.stem([0, .5, 1].map(at), .004, [.09, .1, .04], { sides: 3, sway: .7, beat });
    for (let k = 0, m = Math.max(3, Math.round(l / .06)); k < m; k++) { const t = (k + r() * .7) / m, side = k % 2 ? 1 : -1; g.leaf({ at: at(t), long: between(r, .075, .12) * (1.15 - t * .4), kind: r() < .05 ? 'yellow' : kind, /* (two triangles each: a street has hundreds) */ near: 0, yaw: Math.PI / 2 + side * between(r, .2, 1.3), rise: between(r, -.6, .2), droop: between(r, .3, .8), roll: between(r, -.4, .4), fold: .25, tint: [between(r, .8, 1.1), between(r, .85, 1.1), .85], open: .6 + .4 * t, sway: .7 * t, beat }); }
  }
}
/** creepers: strings of leaves that hang over an edge. With `leaves` they are real ones */
export function creeper(s: Shape, r: Dice, x0: number, x1: number, y: number, z: number, long: number, far?: boolean, leaves?: Green): void {
  if (leaves && !far) { strands(leaves, r, x0, x1, y, z, long); return; }
  const n = Math.max(1, Math.round((x1 - x0) * (far ? 3 : 8)));
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (i + r()) / n, l = long * (.2 + r() * r() * .8), dark = plain([.02 + r() * .02, .06 + r() * .05, .018], { wet: .5 }), pale = plain([.05, .13 + r() * .05, .03], { wet: .5 });
    if (far) { s.quad([x - .06, y - l, z + .02], [x + .05, y - l * .9, z + .02], [x + .09, y, z], [x - .09, y, z], dark); continue; }
    const m = Math.min(12, Math.max(2, Math.round(l * 13)));
    for (let k = 0; k < m; k++) { const t = (k + r() * .8) / m, q = (.055 - t * .025) * between(r, .7, 1.4), a = r() * 6.283, X = x + Math.sin(t * 4 + i * 2) * .06 + (r() - .5) * .05, Y = y + .03 - t * l, Z = z + .03 + r() * .05, u: V3 = [Math.cos(a) * q, Math.sin(a) * q, (r() - .5) * q], v: V3 = [-u[1] * .55, u[0] * .55, (r() - .5) * q]; s.quad([X - u[0], Y - u[1], Z - u[2]], [X - v[0] * -1, Y - v[1] * -1, Z - v[2]], [X + u[0], Y + u[1], Z + u[2]], [X + v[0] * -1, Y + v[1] * -1, Z + v[2]], r() < .3 ? pale : dark); }
  }
}

/** A window cage: bars, a tray of tin with a household on it, and mostly a roof. The origin is the lower middle of the window. */
export function cage(s: Shape, o: Hang & { wide: number; tall: number; /** where its bars and its small household go, if not into `s` */ small?: Shape }): void {
  const { far, small: q0 = s } = o, simple = fewer.phone || least(s) > 0, r = dice(o.seed), d = between(r, .45, .75), w = o.wide / 2 + .08, y0 = -between(r, .08, .3), y1 = o.tall + .08, paint = rust(r), belly = r() < .3 ? .13 : 0, mid = y0 + (y1 - y0) * .38, roof = r() < .75, shirt = r() < .5, vine = r() < .35, own = dice(o.seed + 700);
  const f = (y: number): number => y < mid ? d + belly : d;
  s.box([-w, y0 - .03, 0], [w, y0, d + belly], tin(r), { skip: 'z' });
  const m = far ? 6 : Math.round(o.wide / .13); for (let i = 0; i <= m; i++) { const x = -w + 2 * w * i / m; bar(q0, [x, y0, f(y0)], [x, mid, f(y0)], far ? .011 : .006, paint, far); if (belly && !far) bar(q0, [x, mid, d + belly], [x, mid + .1, d], .006, paint); bar(q0, [x, mid + (belly ? .1 : 0), d], [x, y1, d], far ? .011 : .006, paint, far); }
  for (const x of [-w, w]) for (let i = 1; i < (far ? 2 : 4); i++) bar(q0, [x, y0, d * i / 4], [x, y1, d * i / 4], .006, paint, far);
  for (const y of far ? [mid, y1] : [y0 + .02, y0 + (mid - y0) / 2, mid, mid + (y1 - mid) / 2, y1]) { if (far) bar(s, [-w, y, f(y)], [w, y, f(y)], .012, paint, true); else for (const [a, b] of [[[-w, y, 0], [-w, y, f(y)]], [[-w, y, f(y)], [w, y, f(y)]], [[w, y, f(y)], [w, y, 0]]] as [V3, V3][]) bar(q0, a, b, .009, paint); }
  // what does not fit in the room
  let x = -w + .12; while (x < w - .2) { const k = r(), q = between(r, .16, .32); if (k < .3) pot(q0, own, [x + q / 2, y0, d * .55], q, far); else if (k < .75) { const lo: V3 = [x, y0, d * .2], hi: V3 = [x + q, y0 + between(r, .14, .5), d * .85], c = k < .5 ? CARD : k < .62 ? plastic(pick(r, PLASTICS)) : painted([.3, .3, .26]); if (far || simple || (k >= .5 && k < .62)) s.box(lo, hi, c, { skip: 'y' }); else crate(s, lo, hi, dice(o.seed + 1300 + Math.round(x * 50))); } else if (!far) { const c = plastic(pick(r, PLASTICS)), mid: V3 = [x + q / 2, y0, d * .5]; if (simple) can(q0, mid, q * .4, .28, c, 8); else butt(q0, mid, q * .4, .3, c); } x += q + (far ? .22 : .06); }
  if (shirt) { const X = between(own, -w * .5, w * .2), c = linen(own); if (far) s.quad([X, y1 - .7, d + .02], [X + .4, y1 - .66, d + .02], [X + .4, y1 - .02, d + .02], [X, y1 - .02, d + .02], c); else hung(q0, [X, X + .42], y1 - .01, .7, d + .035, c, { folds: 3, deep: .02, seed: o.seed }); }
  if (roof) s.at([0, y1 + .14, 0], 0, () => sheet(s, o.wide + between(own, .25, .6), d + between(own, .15, .4), .14, tin(own), own, far));
  if (vine) creeper(q0, own, -w * .2, w, y0, d + .02, .9, far, o.leaves);
}

/** A roof of odd sheets of tin on brackets. The origin is the middle of its upper edge. */
export function leanTo(s: Shape, o: Hang & { wide: number; out?: number }): void {
  const { far } = o, r = dice(o.seed), out = o.out ?? between(r, .6, 1.2), drop = out * between(r, .22, .5), n = Math.max(2, Math.round(o.wide / 1.4));
  sheet(s, o.wide, out, drop, tin(r), r, far); if (!far && o.wide > 1.4) s.at([between(r, -.4, .4) * o.wide, .02, .06], between(r, -4, 4), () => sheet(s, between(r, .5, .9), out * .7, drop * .7, dye(tin(r), .7), r)); // a patch laid over a hole
  for (let i = 0; i < n; i++) { const x = -o.wide / 2 + .1 + (o.wide - .2) * i / (n - 1); bar(s, [x, -drop - .45, .01], [x, -drop - .03, out * .85], far ? .02 : .014, STEEL, far); if (!far) bar(s, [x, -.03, .01], [x, -drop - .03, out * .95], .014, STEEL); }
  if (!far) for (let i = 0; i < 3; i++) if (r() < .6) { const t = between(r, .2, .7), x = between(r, -.42, .42) * o.wide; s.at([x, -drop * t, out * t], r() * 90, () => s.box([-.1, 0, -.05], [.1, .07, .05], p('paving-blocks', [1.6, 1, .8]))); } // bricks, against the wind
  if (r() < .3) creeper(s, r, -o.wide * .5, -o.wide * .1, -drop, out, .7, far, o.leaves);
}

/** One shirt, one pair of trousers or a sheet, hung by its upper edge at `y` from x. Gives how wide it is. */
function garment(s: Shape, r: Dice, x: number, y: number, z: number, far?: boolean): number {
  const k = r(), c = linen(r), w = k < .4 ? between(r, .5, .62) : k < .7 ? .4 : between(r, .7, 1.1), l = k < .4 ? between(r, .6, .75) : k < .7 ? between(r, .8, 1) : between(r, .7, 1.15), tilt = between(r, -.03, .03), roll = r(), roll2 = r();
  const flat = (x0: number, x1: number, y0: number, y1: number): void => { const a: V3 = [x0, y0 + tilt, z + .02], b: V3 = [x1, y0, z], d: V3 = [x1, y1, z], e: V3 = [x0, y1, z]; s.quad(a, b, d, e, c); s.quad(b, a, e, d, dye(c, .8)); };
  if (far) { flat(x, x + w, y - l, y); return w; }
  const fine = .6;
  if (k < .4) { hung(s, [x + .1, x + w - .1], y, l, z, c, { folds: 2, deep: .02, seed: roll * 9, fine }); for (const a of [0, 1]) { const x0 = a ? x + w - .13 : x, y1 = y - .02, y0 = y1 - l * .45, e: [V3, V3, V3, V3] = [[x0, y0, z + .02], [x0 + .13, y0, z + .02], [x0 + .13, y1, z + .008], [x0, y1, z + .008]]; s.quad(e[0], e[1], e[2], e[3], c); s.quad(e[1], e[0], e[3], e[2], dye(c, .8)); } }
  else if (k < .7) for (const a of [0, 1]) hung(s, [x + a * w * .52, x + w * .48 + a * w * .52], y, l * (a ? 1 : .97), z + a * .012, c, { folds: 1, deep: .018, seed: a, fine });
  else hung(s, [x, x + w], y, l, z, c, { folds: 3, deep: .03, seed: roll * 9, flare: roll2 * .12 - .02, fine });
  return w;
}
/** Washing on poles that stand out from the wall: bamboo pushed through brackets, clothes along it. Clothes hang 1.2 m at most. */
export function washing(s: Shape, o: Hang & { wide: number; out?: number }): void {
  const { far } = o, r = dice(o.seed), out = o.out ?? between(r, .6, 1.1), two = r() < .5, rows = far || !two ? 1 : 2, w = o.wide / 2, cane = p('wood-planks', [1.9, 1.6, .9], { wet: .5 });
  for (const x of [-w * .85, w * .85]) { bar(s, [x, .04, 0], [x, .02, out + .06], far ? .02 : .012, STEEL, far); if (!far) bar(s, [x, -.45, 0], [x, .02, out * .7], .01, STEEL); }
  for (let j = 0; j < rows; j++) { const z = out - j * .38, dip = between(r, -.05, .05); if (far) bar(s, [-w - .1, 0, z], [w + .1, 0, z], .014, cane, true); else s.tube([[-w - .15, dip, z], [w + .15, -dip, z]], .014, cane, 5); let x = -w + between(r, 0, .2); while (x < w - .35) { x += garment(s, r, x, .012, z, far) + between(r, .04, .22) + j * r() * .3; } }
}
/** A washing line from a to b, right across a street, with a dip in it. */
export function line(s: Shape, a: V3, b: V3, o: Hang): void {
  const r = dice(o.seed), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(d[0], d[2]), sag = long * .05, turn = Math.atan2(-d[2], d[0]) * 180 / Math.PI;
  wire(s, a, b, sag, o.far ? .012 : .005, plain([.05, .05, .05]), o.far ? 3 : 8);
  s.at(a, turn, () => { let x = between(r, .3, 1); while (x < long - .9) { const t = (x + .3) / long; x += garment(s, r, x, d[1] * t - Math.sin(t * Math.PI) * sag, 0, o.far) + between(r, .05, o.far ? 1.1 : .5); } });
}
/** A ledge crowded with pots, tins and creepers. */
export function greens(s: Shape, o: Hang & { wide: number }): void {
  const { far } = o, r = dice(o.seed), w = o.wide / 2, d = .3; s.box([-w, -.05, 0], [w, 0, d], r() < .5 ? PLANK : p('concrete-plain', [.8, .8, .8], { wet: .9, grime: 1 }), { skip: 'z' });
  if (!far) { for (const x of [-w * .8, w * .8]) bar(s, [x, -.3, 0], [x, -.05, d * .8], .012, STEEL); bar(s, [-w, .16, d], [w, .16, d], .007, STEEL); for (const x of [-w, 0, w]) bar(s, [x, 0, d], [x, .16, d], .007, STEEL); }
  for (let x = -w + .12; x < w - .08; x += between(r, .2, .34) * (far ? 1.7 : 1)) pot(s, r, [x, 0, d * between(r, .35, .65)], between(r, .2, .36), far);
  creeper(s, r, -w, -w + o.wide * between(r, .4, 1), 0, d + .01, between(r, .7, 1.5), far, o.leaves);
}
/** The box of an air conditioner: on brackets, streaked, some with a fan, some with slats, one in five tied up with wire. */
export function airBox(s: Shape, o: Hang): void {
  const { far } = o, r = dice(o.seed), w = between(r, .62, .86) / 2, h = between(r, .42, .58), d = between(r, .3, .46), c = p('metal-sheet', pick(r, [[1.6, 1.55, 1.4], [1.2, 1.2, 1.15], [1.4, 1.2, .95]] as RGB[]), { wet: .8, grime: 1 }), old = r() < .5, black = plain([.018, .018, .02], { wet: .3 });
  s.box([-w, 0, .06], [w, h, .06 + d], c, { bevel: far ? 0 : .02 }); const z = .06 + d + .004;
  if (far) { s.quad([-w * .6, h * .15, z], [w * .5, h * .15, z], [w * .5, h * .85, z], [-w * .6, h * .85, z], black); bar(s, [w * .8, -1.4, .05], [w * .8, h * .2, .1], .014, plain([.24, .24, .22]), true); return; }
  if (old) { s.box([-w * .85, h * .12, z - .004], [w * .45, h * .88, z], black, { skip: 'z' }); for (let i = 0; i < 7; i++) s.box([-w * .85, h * (.14 + i * .105), z], [w * .45, h * (.17 + i * .105), z + .012], c, { skip: 'zxX' }); }
  else { const q = h * .41, cx = -w * .25; const n = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; const m = s.point([cx, h / 2, z], [0, 0, 1], 0, 0, black), u = s.point([cx + Math.cos(a) * q, h / 2 + Math.sin(a) * q, z], [0, 0, 1], 0, 0, black), v = s.point([cx + Math.cos(b) * q, h / 2 + Math.sin(b) * q, z], [0, 0, 1], 0, 0, black); s.tri(m, u, v); } for (let i = 1; i <= 3; i++) s.tube(Array.from({ length: 13 }, (_, k) => [cx + Math.cos(k / 6 * Math.PI) * q * i / 3, h / 2 + Math.sin(k / 6 * Math.PI) * q * i / 3, z + .012] as V3), .004, ZINC, 3); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; bar(s, [cx - Math.cos(a) * q, h / 2 - Math.sin(a) * q, z + .014], [cx + Math.cos(a) * q, h / 2 + Math.sin(a) * q, z + .014], .004, ZINC); } }
  // what people did about the rain and the drip
  const top = r(), under = r(), long = between(r, .06, .24);
  if (top < .35) { s.quad([-w - .05, h + .02, .12 + d + long], [w + .08, h + .02, .1 + d + long], [w + .08, h + .1 + long * .4, 0], [-w - .05, h + .1 + long * .4, 0], tin(r)); s.quad([w + .08, h + .01, .1 + d + long], [-w - .05, h + .01, .12 + d + long], [-w - .05, h + .09 + long * .4, 0], [w + .08, h + .09 + long * .4, 0], DARK); s.box([-.1, h + .05, .1], [.1, h + .14, .2], p('paving-blocks', [1.6, 1, .8])); }
  else if (top < .6) s.box([-w * between(r, .5, .9), h, .1], [w * between(r, .1, .8), h + long + .06, .04 + d], CARD, { bevel: .008, skip: 'y' });
  if (under < .3) can(s, [w * .5, -.05 - long - .12, d * .6], .08, .12, plastic(pick(r, PLASTICS)), 9); else if (under < .5) s.box([-w * .9, -.09 - long * .2, .04], [w * .9, -.05, d + .1], ZINC);
  for (const x of [-w * .75, w * .7]) { s.box([x, -.045, 0], [x + .03, 0, d + .08], STEEL); bar(s, [x + .015, -.35, .01], [x + .015, -.03, d * .8], .01, STEEL); }
  s.tube([[w * .8, h * .2, .1], [w * .85, -.5, .05], [w * .75, -1.4, .04]], .011, plain([.24, .24, .22]), 4); s.tube([[w * .6, h * .5, .06], [w * 1.2, h * .75, .03], [w * 1.25, h + .5, .01]], .014, plain([.03, .03, .03]), 4);
}
/** A balcony somebody lives on: rails, a wall or a cage, a roof, boxes, plants and washing. The origin is the middle of its floor. */
export function homeBalcony(s: Shape, o: Hang & { wide: number; out?: number; /** nothing on it is higher than its rail or hangs down from it */ low?: boolean; /** which it is, for whoever knows that already; else its number says it */ kind?: 'rail' | 'wall' | 'cage'; /** the same pots in the same places from near and far, for whoever changes from the one to the other before one's eyes */ same?: boolean }): void {
  const { far } = o, r = dice(o.seed), w = o.wide / 2, d = o.out ?? between(r, .8, 1.25), k = r(), kind = o.kind ?? (k < .4 ? 'rail' : k < .7 ? 'wall' : o.low ? 'rail' : 'cage'), paint = rust(r), cast = p('concrete-stained', [.75, .76, .78], { wet: .8, grime: 1 }), high = kind === 'cage' ? 2.2 : 1.02, cupboard = r() < .6 && !o.low, left = r() < .5, tall = between(r, .9, 1.6), broom = r() < .7 && !o.low, clothes = r() < .6 && !o.low, roof = (kind === 'cage' || r() < .4) && !o.low, vine = r() < .35 && !o.low, own = dice(o.seed + 700);
  s.box([-w, -.16, 0], [w, 0, d], cast, { bevel: far ? 0 : .02, skip: 'z' }); if (!far) for (const x of [-w + .2, w - .2]) s.box([x - .05, -.4, 0], [x + .05, -.16, d * .55], cast, { skip: 'zY' });
  if (kind === 'wall') { const c = p(pick(r, ['plaster-mossy', 'plaster-teal', 'tile-white', 'plaster-pink']), pick(r, [[.75, .78, .78], [.6, .6, .56]] as RGB[]), { wet: .8, grime: 1 }); s.box([-w, 0, d - .09], [w, .95, d], c, { skip: 'y' }); for (const x of [-w, w - .09]) s.box([x, 0, 0], [x + .09, .95, d - .09], c, { skip: 'yzZ' }); if (!far) s.box([-w - .02, .95, d - .11], [w + .02, 1, d + .02], cast, { bevel: .01 }); }
  else { const n = far ? 8 : Math.round(o.wide / .14); for (let i = 0; i <= n; i++) { const x = -w + .03 + (o.wide - .06) * i / n; bar(s, [x, .02, d - .04], [x, high, d - .04], far ? .012 : .007, paint, far); } if (!far) for (const x of [-w + .03, w - .03]) for (let z = .12; z < d - .06; z += .15) bar(s, [x, .02, z], [x, high, z], .007, paint); for (const y of kind === 'cage' ? [1.02, high] : [.1, high]) { bar(s, [-w + .03, y, d - .04], [w - .03, y, d - .04], .016, paint, far); if (!far) for (const x of [-w + .03, w - .03]) bar(s, [x, y, 0], [x, y, d - .04], .014, paint); } }
  // the household: a cupboard, boxes, a broom, pots along the edge
  if (cupboard) { const x = left ? -w + .12 : w - .72, top = tall; s.box([x, 0, .05], [x + .6, top, .45], left ? PLANK : painted([.2, .26, .24]), { skip: 'yz' }); if (!far) s.box([x + .05, top, .08], [x + .4, top + .24, .4], CARD); }
  if (!far && broom) bar(s, [w * .3, .05, d - .2], [w * .42, 1.35, d - .1], .012, PLANK);
  const edge = kind === 'wall' ? 1 : .02; for (let x = -w + .2; x < w - .15; x += between(own, .3, .7) * (far && !o.same ? 1.8 : 1)) if (own() < .6) { const size = between(r, .22, .36), at: V3 = [x, edge, d - (kind === 'wall' ? .05 : .22)]; pot(s, o.same ? dice(o.seed * 7 + Math.round(x * 50)) : own, at, size, far); if (far && o.same) s.box([x - size * .36, edge, at[2] - size * .36], [x + size * .36, edge + size * .6, at[2] + size * .36], p('tile-brown', [1.3, .8, .6]), { skip: 'yzxX' }); }
  if (clothes) s.at([0, 2.05, 0], 0, () => washing(s, { wide: o.wide * .8, out: d - .12, seed: o.seed + 5, far })); if (roof) s.at([0, 2.42, 0], 0, () => sheet(s, o.wide + .3, d + .3, .16, tin(own), own, far)); if (vine) creeper(s, own, -w, 0, edge, d + .02, 1.1, far, o.leaves);
}
/** A water tank on a roof: a steel drum on legs, a blue plastic one, or a square one of sheets. */
export function tank(s: Shape, o: Hang): void {
  const { far } = o, r = dice(o.seed), k = r(), q = between(r, .55, .9), y = between(r, .5, 1.4), h = between(r, 1.1, 1.7), sides = far ? 7 : 18;
  if (k < .7) { const c = k < .35 ? plain([.03, .1, .22], { wet: .5 }) : p('metal-sheet', [1.2, 1.2, 1.2], { wet: 1, grime: .8 }); turned(s, [0, y, 0], [[q, 0], [q, h], [q * .45, h + q * .3], [0, h + q * .32]], c, sides); if (!far) { for (const t of [.25, .5, .75]) turned(s, [0, y + h * t, 0], [[q, 0], [q + .025, .02], [q + .025, .05], [q, .07]], c, 18); can(s, [q * .2, y + h + q * .24, 0], .16, .08, DARK, 10); } }
  else { s.box([-q, y, -q], [q, y + h, q], p('metal-green', [1.4, 1.5, 1.5], { wet: 1, grime: .9 }), { bevel: far ? 0 : .02 }); if (!far) for (const f of [0, 90, 180, 270]) s.at([0, y, 0], f, () => { for (const x of [-q / 3, q / 3]) s.box([x - .02, 0, q], [x + .02, h, q + .03], STEEL); }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const t = q * .72; if (far) s.box([a * t - .05, 0, b * t - .05], [a * t + .05, y, b * t + .05], STEEL, { skip: 'yY' }); else { s.tube([[a * t, 0, b * t], [a * t, y, b * t]], .04, STEEL, 6); bar(s, [a * t, .1, b * t], [-a * t, y - .1, b * t], .018, STEEL); } }
  s.tube([[q + .05, y + .15, 0], [q + .22, y + .1, 0], [q + .22, 0, 0]], .03, STEEL, far ? 3 : 6); if (!far) { for (const z of [-.16, .16]) bar(s, [z, 0, q + .06], [z, y + h, q + .06], .014, STEEL); for (let i = 1; i < (y + h) / .3; i++) bar(s, [-.16, i * .3, q + .06], [.16, i * .3, q + .06], .01, RUB); }
}
/** A mast of aerials, wired up by everybody in the house. */
export function aerial(s: Shape, o: Hang): void {
  const { far } = o, r = dice(o.seed), h = between(r, 2.2, 4.2), bars = far ? 3 : 7, t = far ? .02 : .006; s.tube([[0, 0, 0], [between(r, -.1, .1), h, 0]], far ? .025 : .018, STEEL, far ? 3 : 6);
  const heads = far ? 1 : 1 + Math.floor(r() * 3); for (let k = 0; k < heads; k++) s.at([0, h - .15 - k * .55, 0], r() * 360, () => { bar(s, [-.6, 0, 0], [.6, 0, 0], far ? .015 : .009, INOX, far); for (let i = 0; i < bars; i++) { const x = -.55 + 1.1 * i / (bars - 1), l = .22 + .2 * i / bars; s.tube([[x, 0, -l], [x, 0, l]], t, INOX, 3); } });
  if (!far) for (let i = 0; i < 3; i++) { const a = r() * 6.283; wire(s, [0, h * .7, 0], [Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], .02, .004, STEEL, 2); }
}
