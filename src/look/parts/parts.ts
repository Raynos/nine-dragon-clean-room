// The parts a street is built from (rows L24a and L24b). Every part is a plain function that draws into a Shape round its
// own origin, facing +z, with the ground at y = 0. Lengths are metres.
//
// AN OPEN DOOR AND A SHUT ONE never look alike, and the difference is never only a colour:
//   open   a lamp burns over it, you see a lit hall behind real depth, its leaf stands folded in, its step is worn pale
//   shut   no lamp, no depth: the leaf is flush and dark, and a barred gate with a padlock stands across it
import type { Paint, Shape, V3 } from './shape';
import neon from './neon.json';
import outline from './outline.json';

type RGB = readonly [number, number, number];
const p = (scan: string, tint: RGB = [1, 1, 1], more: Partial<Paint> = {}): Paint => ({ scan, tint, ...more });
export const WARM: RGB = [1, .6, .31], COLD: RGB = [.62, .92, 1], PINK: RGB = [1, .13, .42], RED: RGB = [1, .1, .06], TEAL: RGB = [.06, 1, .72], GOLD: RGB = [1, .56, .1], VIOLET: RGB = [.72, .16, 1], GREEN: RGB = [.1, 1, .3];

const STEEL = p('metal-flaking', [.8, .8, .82], { wet: .7, grime: .5 }), DARK = p('metal-green', [.7, .7, .7], { wet: .6, grime: .6 });
const CAST = p('concrete-cast', [.62, .64, .68], { wet: .7, grime: .8 }), STONE = p('concrete-stained', [.6, .62, .66], { wet: .7, grime: .8 });

// ---- L24a: arches, piers, rails, covered bridges, tower rings

/** A pier: a wide foot, a tapering shaft with cut corners, and a head that spreads to carry what lies on it. */
export function pier(s: Shape, o: { high: number; wide?: number; deep?: number; paint?: Paint; head?: boolean }): void {
  const w = (o.wide ?? 1.4) / 2, d = (o.deep ?? 1.4) / 2, paint = o.paint ?? CAST, head = o.head === false ? 0 : Math.min(1.1, o.high * .2), cut = Math.min(w, d) * .22;
  const ring = (y: number, k: number): V3[] => { const a = w * k, b = d * k, c = cut * k; return [[a - c, y, b], [a, y, b - c], [a, y, c - b], [a - c, y, -b], [c - a, y, -b], [-a, y, c - b], [-a, y, b - c], [c - a, y, b]]; };
  const steps: [number, number][] = [[0, 1.3], [.42, 1.3], [.62, 1.08], [o.high - head, .94], [o.high - head * .3, head ? 1.5 : .94], [o.high, head ? 1.5 : .94]];
  for (let i = 0; i + 1 < steps.length; i++) {
    const a = ring(...steps[i]), b = ring(...steps[i + 1]), top = o.high - steps[i + 1][0];
    if (steps[i + 1][0] - steps[i][0] < 1e-3) continue;
    for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; s.quad(a[k], a[j], b[j], b[k], paint, { v0: steps[i][0], u0: k * .9, top, base: steps[i][0] }); }
  }
}

/** An arch across x: `span` between its feet, `rise` from foot to crown, a flat top `over` above the crown. */
export function arch(s: Shape, o: { span: number; rise: number; deep: number; over?: number; foot?: number; paint?: Paint; steps?: number }): void {
  const { span, rise, deep } = o, over = o.over ?? .9, foot = o.foot ?? .9, paint = o.paint ?? CAST, n = o.steps ?? 20, z = deep / 2, top = rise + over, half = span / 2;
  const at = (i: number, grow = 0): [number, number] => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * (half + grow), Math.sin(a) * (rise + grow)]; };
  for (let i = 0; i < n; i++) {
    const [x0, y0] = at(i), [x1, y1] = at(i + 1);
    for (const [side, l, r] of [[1, [x0, y0], [x1, y1]], [-1, [x1, y1], [x0, y0]]] as const) {
      const n0: V3 = [0, 0, side], a = s.point([l[0], l[1], z * side], n0, l[0] * side, l[1], paint, top - l[1]), b = s.point([r[0], r[1], z * side], n0, r[0] * side, r[1], paint, top - r[1]);
      const c = s.point([r[0], top, z * side], n0, r[0] * side, top, paint, 0), d = s.point([l[0], top, z * side], n0, l[0] * side, top, paint, 0);
      s.tri(a, b, c); s.tri(a, c, d);
      // the ring of the arch stands proud of the wall
      const e = side > 0 ? [at(i), at(i + 1), at(i + 1, .34), at(i, .34)] : [at(i + 1), at(i), at(i, .34), at(i + 1, .34)], f = (z + .09) * side;
      s.quad([...e[0], f], [...e[1], f], [...e[2], f], [...e[3], f], paint, { u0: i * .5, top: 9, base: 9 });
      s.quad([...e[3], f], [...e[2], f], [...e[2], z * side], [...e[3], z * side], paint, { top: 9, base: 9 });
    }
    s.quad([x1, y1, z + .09], [x0, y0, z + .09], [x0, y0, -z - .09], [x1, y1, -z - .09], { ...paint, wet: .15 }, { u0: i * .7, top: 9, base: 9 });
  }
  for (const side of [-1, 1]) if (foot > 0) s.box([side > 0 ? half : -half - foot, 0, -z], [side > 0 ? half + foot : -half, top, z], paint, { bevel: .05, skip: 'y' });
  // a string course and the way across
  s.box([-half - foot - .1, top, -z - .14], [half + foot + .1, top + .22, z + .14], paint, { bevel: .04, top: p('paving-slabs', [.7, .7, .74], { wet: 1 }) });
}

/** A street rail along a line of ground points: a thick round top rail a hand could hold, two thin ones, posts on plates. */
export function rail(s: Shape, line: readonly V3[], o: { high?: number; every?: number; paint?: Paint } = {}): void {
  const high = o.high ?? 1.12, paint = o.paint ?? p('metal-flaking', [1.5, .62, .5], { wet: 1, grime: .35 }), lift = (h: number): V3[] => line.map(([x, y, z]) => [x, y + h, z]);
  s.tube(lift(high), .042, paint, 10, true);
  for (const h of [high * .66, high * .33]) s.tube(lift(h), .017, paint, 6);
  let left = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d), every = o.every ?? 1.5;
    for (; left <= long + .001; left += every) {
      const t = left / long, x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = a[2] + d[2] * t;
      s.tube([[x, y, z], [x, y + high - .03, z]], .026, paint, 8);
      s.box([x - .075, y, z - .075], [x + .075, y + .016, z + .075], paint, { skip: 'y' });
    }
    left -= long;
  }
}

/** A covered bridge along x: girders under a floor, a row of lit windows on both sides, a tiled roof with eaves. */
export function coveredBridge(s: Shape, o: { long: number; wide?: number; high?: number; lit?: number; roof?: 'tiles' | 'tin'; seed?: number }): void {
  const { long } = o, w = (o.wide ?? 3) / 2, h = o.high ?? 2.9, lit = o.lit ?? 1, bays = Math.max(2, Math.round(long / 1.5)), step = long / bays, x0 = -long / 2;
  // (painted once in a pale green: seen from below against a dark wall, bare iron was one black bar)
  const iron = p('metal-flaking', [1.5, 1.8, 1.7], { wet: .7, grime: .45 }), boards = p('wood-planks', [1.35, 1.5, 1.5], { wet: .6, grime: .5 });
  const wood = p('wood-dark', [.9, .8, .75], { wet: .6, grime: .5 }), roof = p(o.roof === 'tin' ? 'roof-tin' : 'roof-tiles', [.8, .85, .95], { wet: 1, grime: .4 });
  for (const z of [-w, w]) {
    const f = z > 0 ? 1 : -1;
    s.box([x0, -.5, z - .1], [-x0, .1, z + .1], iron, { bevel: .02 });
    s.box([x0, -.56, z - .18], [-x0, -.5, z + .18], iron);
    s.box([x0, .1, z - .06], [-x0, .95, z + .06], boards, { skip: 'yY' });
    s.box([x0, .95, z - .11], [-x0, 1.03, z + .11], wood);
    s.box([x0, h - .3, z - .1], [-x0, h, z + .1], wood);
    for (let i = 0; i <= bays; i++) {
      const x = x0 + i * step;
      s.box([x - .07, .1, z - .1], [x + .07, h - .3, z + .1], wood, { bevel: .015 });
      if (i === bays) break;
      for (const t of [1 / 3, 2 / 3]) s.box([x + step * t - .018, 1.03, z - .03], [x + step * t + .018, h - .3, z + .03], wood, { skip: 'yY' });
      s.box([x, 2.05, z - .025], [x + step, 2.09, z + .025], wood, { skip: 'xX' });
      // (a cross brace on the girder: the bridge reads as iron from below)
      s.tube([[x, -.48, z + .11 * f], [x + step, .08, z + .11 * f]], .03, iron, 5);
    }
    for (let i = 0; i < bays; i++) {
      const x = x0 + i * step, r = Math.abs(Math.sin((i + 3) * 12.9 + (o.seed ?? 1) * 7.7) * 999) % 1;
      s.pane(f > 0 ? { at: [x + .07, 1.03, z - .02], wide: step - .14, tall: h - 1.33, room: 6, lit: lit * (.5 + r * .5), colour: [1.5, 1.0, .55] }
        : { at: [x + step - .07, 1.03, z + .02], right: [-1, 0, 0], wide: step - .14, tall: h - 1.33, room: 6, lit: lit * (.5 + r * .5), colour: [1.5, 1.0, .55] });
    }
  }
  s.box([x0, -.1, -w], [-x0, .04, w], p('wood-planks', [.8, .8, .8], { wet: .3 }), { skip: 'xX' });
  // the roof: two slopes with a little flare, and its underside
  const over = .55, ridge = h + .85, end = .35;
  for (const f of [1, -1]) {
    const pts: [number, number][] = [[0, ridge], [w * .55, h + .32], [w + over, h - .02]];
    for (let i = 0; i < 2; i++) {
      const [z1, y1] = pts[i], [z2, y2] = pts[i + 1], a: V3 = [(x0 - end) * f, y2, z2 * f], b: V3 = [(-x0 + end) * f, y2, z2 * f], c: V3 = [(-x0 + end) * f, y1, z1 * f], d: V3 = [(x0 - end) * f, y1, z1 * f];
      s.quad(a, b, c, d, roof, { v0: -i, top: 9, base: 9 });
      s.quad([a[0], a[1] - .09, a[2]], [d[0], d[1] - .09, d[2]], [c[0], c[1] - .09, c[2]], [b[0], b[1] - .09, b[2]], wood, { top: 9, base: 9 });
      if (i) s.quad([a[0], a[1] - .09, a[2]], [b[0], b[1] - .09, b[2]], b, a, wood, { top: 9, base: 9 });
    }
    s.tube([[x0 - end, h - .08, (w + over + .06) * f], [-x0 + end, h - .08, (w + over + .06) * f]], .055, DARK, 6);
  }
  s.tube([[x0 - end, ridge + .03, 0], [-x0 + end, ridge + .03, 0]], .1, roof, 6, true);
  // bare bulbs under the deck, for whoever walks below
  if (lit) for (const x of [-long * .22, long * .22]) { s.tube([[x, -.1, w + .1], [x, -.95, w + .3]], .008, DARK, 4); s.tube([[x, -1.03, w + .3], [x, -.95, w + .3]], .04, { scan: 'plain', tint: WARM, glow: .8 }, 8, true); s.lamp({ at: [x, -1.05, w + .55], colour: WARM, power: 20 * lit, reach: 5, kind: 'lamp' }); }
  for (let i = 1; i < bays; i += 3) s.lamp({ at: [x0 + i * step, h - .4, 0], colour: WARM, power: 26 * lit, reach: 9, kind: 'room' });
}

/** One gallery of a hollow tower: a ring street round its inside, with doors and windows behind and a rail in front. */
export function towerRing(s: Shape, o: { radius: number; high?: number; walk?: number; from?: number; to?: number; bays?: number; lit?: number; seed?: number; rail?: boolean }): void {
  const h = o.high ?? 3.6, walk = o.walk ?? 2.2, from = (o.from ?? 0) * Math.PI / 180, to = (o.to ?? 360) * Math.PI / 180, r = o.radius, wall = r + walk, bays = o.bays ?? Math.max(6, Math.round((to - from) * wall / 3.4));
  const loop = Math.abs(to - from - Math.PI * 2) < 1e-6, angle = (i: number): number => from + (to - from) * i / bays;
  const at = (a: number, q: number, y: number): V3 => [Math.cos(a) * q, y, Math.sin(a) * q];
  const line = (q: number, y: number): V3[] => Array.from({ length: loop ? bays : bays + 1 }, (_, i) => at(angle(i), q, y));
  // floor, its thick lip, and the underside with its brackets
  s.sweep([[0, 0], [walk, 0], [walk, -.32], [.28, -.32], [.28, -.5], [0, -.5]], line(r, 0).reverse(), p('concrete-stained', [.55, .57, .6], { wet: .7, grime: .8 }), { loop, closed: true });
  const lit = o.lit ?? .7;
  for (let i = 0; i < bays; i++) {
    const a = (angle(i) + angle(i + 1)) / 2, wide = 2 * wall * Math.tan((to - from) / bays / 2), n = Math.abs(Math.sin((i + 1) * 78.2 + (o.seed ?? 0) * 13.1) * 4375) % 1, m = (n * 7.13) % 1;
    s.at(at(a, wall, 0), 270 - a * 180 / Math.PI, () => {
      const isDoor = n < .3, near = o.rail !== false, x = wide / 2, hole: Hole = isDoor ? [-DOOR.wide / 2, 0, DOOR.wide / 2, DOOR.high] : [-wide * .32, .85, wide * .32, 2.35];
      wallWith(s, [-x, 0, x, h], [hole], p(['concrete-plain', 'plaster-mossy', 'concrete-stained', 'tile-worn'][Math.floor(m * 4)], [.95, .95, .98], { wet: .3, grime: .8 }), isDoor && near ? DOOR.thick : .18);
      if (isDoor && near) door(s, { open: n < .3 * lit });
      else if (isDoor) s.pane({ at: [-DOOR.wide / 2, 0, -.18], wide: DOOR.wide, tall: DOOR.high, room: 6, lit: n < .3 * lit ? .8 : 0 });
      else window(s, { at: [hole[0], hole[1]], wide: hole[2] - hole[0], tall: 1.5, lit: m < lit ? .4 + n * .6 : 0, room: Math.floor(n * 97) % 8, sill: false });
      s.box([-x - .16, 0, -.05], [-x + .16, h, .28], CAST, { bevel: .03, skip: 'yY' });
    });
    if (i % 3 === 1) s.lamp({ at: at(a, r + walk * .5, h - .7), colour: WARM, power: 34 * lit, reach: 10, kind: 'lamp' });
  }
  if (o.rail !== false) { const l = line(r + .12, 0); rail(s, loop ? [...l, l[0]] : l, { every: 1.8 }); }
}

// ---- L24b: walls with openings, doors, fronts, counters, windows, awnings, signs

export type Hole = readonly [x0: number, y0: number, x1: number, y1: number];

/** A wall in the plane z = 0 from (x0, y0) to (x1, y1) with openings cut in it, each with real thickness behind. */
export function wallWith(s: Shape, [x0, y0, x1, y1]: Hole, holes: readonly Hole[], paint: Paint, thick = .3, soffit: Paint = paint): void {
  const sorted = (v: number[], lo: number, hi: number): number[] => [...new Set(v.filter((n) => n > lo && n < hi).concat(lo, hi).map((n) => Math.round(n * 1e4) / 1e4))].sort((a, b) => a - b);
  const xs = sorted(holes.flatMap((h) => [h[0], h[2]]), x0, x1), ys = sorted(holes.flatMap((h) => [h[1], h[3]]), y0, y1);
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (holes.some((h) => cx > h[0] && cx < h[2] && cy > h[1] && cy < h[3])) continue;
    // rain runs down from the nearest edge above: a sill, or the top of the wall
    const edge = holes.filter((h) => h[0] < cx && h[2] > cx && h[1] >= ys[j + 1] - 1e-3).reduce((m, h) => Math.min(m, h[1]), y1);
    s.quad([xs[i], ys[j], 0], [xs[i + 1], ys[j], 0], [xs[i + 1], ys[j + 1], 0], [xs[i], ys[j + 1], 0], paint, { u0: xs[i], v0: ys[j], top: edge - ys[j + 1], base: ys[j] - y0 });
  }
  // A pressed frame and its glass seal a shallow opening completely.
  if (!thick) return;
  const inner = { ...soffit, wet: .15 };
  for (const [a, b, c, d] of holes) {
    s.quad([a, b, 0], [a, b, -thick], [a, d, -thick], [a, d, 0], inner, { v0: b }); s.quad([c, b, -thick], [c, b, 0], [c, d, 0], [c, d, -thick], inner, { v0: b });
    s.quad([c, d, -thick], [c, d, 0], [a, d, 0], [a, d, -thick], inner); if (b > y0 + 1e-3) s.quad([a, b, 0], [c, b, 0], [c, b, -thick], [a, b, -thick], inner);
  }
}

export const DOOR = { wide: 1.05, high: 2.2, thick: .3 };

/** A doorway standing in a hole of `DOOR` size whose lower middle is the origin. */
export function door(s: Shape, o: { open: boolean; tint?: RGB; lamp?: RGB }): void {
  const w = DOOR.wide / 2, h = DOOR.high, frame = p('metal-green', [1.3, 1.3, 1.2], { wet: .4, grime: .5 }), leaf = p('metal-green', o.tint ?? [1.6, 1.7, 1.4], { wet: .2, grime: .7 });
  for (const x of [-w, w - .06]) s.box([x, 0, -.14], [x + .06, h, .03], frame, { bevel: .008, skip: 'y' });
  s.box([-w, h - .06, -.14], [w, h, .03], frame, { bevel: .008 });
  if (o.open) {
    // a step worn pale by feet, the hall behind it, and the leaf folded back inside
    s.box([-w - .16, 0, -.3], [w + .16, .11, .34], p('paving-slabs', [1.35, 1.3, 1.2], { wet: .6, grime: .1 }), { bevel: .03, skip: 'y' });
    const long = 3.6, W = .78, H = 2.45, wall = p('plaster-teal', [1, .95, .8], { wet: 0, grime: .5 }), low = p('tile-white', [.9, .85, .7], { wet: 0, grime: .5 }), z = -.3, e = z - long;
    s.quad([-W, .1, z], [W, .1, z], [W, .1, e], [-W, .1, e], p('tile-mosaic', [1.2, 1.1, 1], { wet: .25 }));
    for (const f of [-1, 1]) {
      const q = (y0: number, y1: number, paint: Paint): void => f < 0 ? s.quad([-W, y0, z], [-W, y0, e], [-W, y1, e], [-W, y1, z], paint, { v0: y0 }) : s.quad([W, y0, e], [W, y0, z], [W, y1, z], [W, y1, e], paint, { v0: y0 });
      q(.1, 1.2, low); q(1.2, H, wall);
      s.quad(f < 0 ? [-W, 0, z] : [w, 0, z], f < 0 ? [-w, 0, z] : [W, 0, z], f < 0 ? [-w, H, z] : [W, H, z], f < 0 ? [-W, H, z] : [w, H, z], wall);
    }
    s.quad([-W, H, e], [W, H, e], [W, H, z], [-W, H, z], wall);
    // the end of the hall: stairs going up into more light
    for (let i = 0; i < 7; i++) s.box([-W, .1 + i * .17, e + 1.75 - i * .25 - .25], [W, .27 + i * .17, e + 1.75 - i * .25], p('paving-slabs', [1.2, 1.15, 1], { wet: 0, grime: .3 }), { skip: 'yxXz' });
    s.quad([-W, .1, e], [W, .1, e], [W, H, e], [-W, H, e], wall, { v0: .1 });
    // (folded right back against the wall of the hall: half open, from one side it would hide the hall and pass for shut)
    s.at([-w + .02, 0, -.3], 99, () => s.box([0, .12, -.045], [w * 2 - .14, h - .08, 0], leaf, { bevel: .006 }));
    const lamp = o.lamp ?? WARM;
    s.box([-.34, H - .06, z - 1.3], [.34, H - .02, z - 1.22], { scan: 'plain', tint: lamp, glow: .5 });
    s.lamp({ at: [0, H - .4, z - 1.2], colour: lamp, power: 24, reach: 6, kind: 'room' });
    // and the lamp over the door
    s.box([-.09, h + .2, 0], [.09, h + .34, .2], frame, { bevel: .01 }); s.box([-.19, h + .13, .06], [.19, h + .2, .3], frame, { bevel: .012 });
    s.box([-.15, h + .105, .09], [.15, h + .13, .27], { scan: 'plain', tint: lamp, glow: .5 });
    s.lamp({ at: [0, h - .02, .42], colour: lamp, power: 30, reach: 6.5, kind: 'lamp' });
  } else {
    const dull = { ...leaf, tint: [.62, .62, .58] as RGB, grime: 1 };
    s.box([-w + .06, 0, -.16], [w - .06, h - .06, -.1], dull, { skip: 'yYxXz' });
    for (const y of [.25, 1.25]) s.box([-w + .19, y, -.1], [w - .19, y + .78, -.085], dull, { bevel: .01, skip: 'z' });
    // the folding gate across it, chained
    const bar = p('metal-flaking', [.75, .75, .78], { wet: .8, grime: .6 }), n = 7;
    for (let i = 0; i <= n; i++) { const x = -w + .08 + (w * 2 - .16) * i / n; s.box([x - .011, .04, .035], [x + .011, h - .08, .057], bar, { skip: 'yY' }); }
    for (let i = 0; i < n; i++) for (const [a, b] of [[.12, .72], [.72, .12], [.74, 1.34], [1.34, .74], [1.36, 1.98], [1.98, 1.36]]) { const x = -w + .08 + (w * 2 - .16) * i / n, X = x + (w * 2 - .16) / n; s.tube([[x, a, .06], [X, b, .06]], .007, bar, 4); }
    for (const y of [.04, h - .1]) s.box([-w + .04, y, .02], [w - .04, y + .035, .07], bar);
    s.box([-.15, 1.06, .07], [.15, 1.11, .09], bar); s.box([-.055, .93, .07], [.055, 1.05, .115], p('metal-sheet', [2, 1.5, .6], { wet: .5 }), { bevel: .012 });
    s.tube([[-.032, 1.04, .09], [-.032, 1.1, .09], [0, 1.13, .09], [.032, 1.1, .09], [.032, 1.04, .09]], .008, p('metal-sheet', [2, 2, 2]), 5);
  }
}

/** A closed shop: a roller shutter down in its rails, its box above, two padlocks. For a hole of wide x high at the origin. */
export function shutFront(s: Shape, o: { wide: number; high: number; tint?: RGB }): void {
  const w = o.wide / 2, h = o.high, shut = p('metal-shutter', o.tint ?? [.6, .64, .66], { wet: .7, grime: 1 });
  s.quad([-w, .06, -.16], [w, .06, -.16], [w, h, -.16], [-w, h, -.16], shut, { v0: 0, base: 0, top: 0 });
  for (const x of [-w, w - .07]) s.box([x, 0, -.2], [x + .07, h, -.06], STEEL, { skip: 'y' });
  s.box([-w, .0, -.2], [w, .085, -.11], STEEL, { bevel: .012, skip: 'y' });
  s.box([-w - .06, h - .02, -.2], [w + .06, h + .34, .16], p('metal-sheet', [.6, .62, .64], { wet: .7, grime: 1 }), { bevel: .025 });
  for (const x of [-w * .55, w * .55]) { s.box([x - .05, .06, -.11], [x + .05, .16, -.06], p('metal-sheet', [1.7, 1.3, .6]), { bevel: .012 }); }
}

/** An open shop with its counter: the goods and the keeper's wall behind are painted, everything within reach is real. */
export function shop(s: Shape, o: { wide: number; high: number; room: number; lit?: number; front?: string; tube?: RGB; stools?: number; /** metres of real floor behind the counter, for somebody to stand on. The wall must be as thick: .52 more */ stand?: number }): void {
  const back = o.stand ? -.52 - o.stand : -.75, w = o.wide / 2, h = o.high, lit = o.lit ?? 1, top: Paint = { scan: 'plain', tint: [.5, .5, .5], metal: 1, wet: .75 }, front = p(o.front ?? 'tile-white', [.8, .75, .68], { wet: .5, grime: .8 }), wood = p('wood-dark', [1, .85, .75], { wet: .1 });
  s.quad([-w, 0, .02], [w, 0, .02], [w, 0, back], [-w, 0, back], p('tile-worn', [.8, .8, .8], { wet: .3, grime: .8 }));
  if (o.stand) { s.lamp({ at: [0, 1.95, -.36], colour: WARM, power: 16 * lit, reach: 4, kind: 'room' }); }
  s.pane({ at: [-w, .0, back], wide: o.wide, tall: h, room: o.room, lit });
  for (const x of [-w, w - .09]) s.box([x, 0, -.14], [x + .09, h, .02], wood, { bevel: .012, skip: 'y' });
  s.box([-w, h - .16, -.14], [w, h, .02], wood, { bevel: .012 });
  // the counter, with a way in at its right end
  const r = w - .85;
  s.box([-w + .09, 0, -.45], [r, .92, .06], front, { bevel: .02, skip: 'yY' }); s.box([-w + .05, .92, -.52], [r + .05, .97, .13], top, { bevel: .014 });
  s.box([-w + .12, .97, -.5], [-w + .12 + .02, 1.36, .0], { scan: 'plain', tint: [.05, .06, .06] }); // the end of the glass
  // pans, a pot, a pile of bowls
  for (let i = 0; i < 3; i++) { const x = -w + .55 + i * .5; if (x < r - .25) { s.box([x - .2, .97, -.4], [x + .2, 1.06, -.1], top, { bevel: .02 }); s.box([x - .17, 1.055, -.37], [x + .17, 1.075, -.13], p('paving-blocks', [[1.8, .7, .3], [.6, 1.2, .4], [1.8, 1.3, .7]][i] as unknown as RGB), { skip: 'y' }); } }
  s.tube([[r - .25, .97, -.2], [r - .25, 1.24, -.2]], .17, top, 16, true);
  // lamps on wires under the beam, and a tube behind it
  const n = Math.max(1, Math.round(o.wide / 1.3));
  for (let i = 0; i < n; i++) {
    const x = -w + o.wide * (i + .5) / n, y = h - .62;
    s.tube([[x, h - .16, -.22], [x, y + .12, -.22]], .006, DARK, 4);
    for (const [y0, y1, r0, r1] of [[y, y + .12, .17, .035]]) for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = (k + 1) / 10 * Math.PI * 2, q = (g: number, u: number, v: number): V3 => [x + Math.cos(g) * u, v, -.22 + Math.sin(g) * u];
      s.quad(q(b, r0, y0), q(a, r0, y0), q(a, r1, y1), q(b, r1, y1), p('metal-green', [1.6, .5, .3], { wet: 0 })); s.quad(q(a, r0, y0), q(b, r0, y0), q(b, r1, y1), q(a, r1, y1), { scan: 'plain', tint: [1, .7, .4], glow: .1 * lit }); }
    s.tube([[x, y + .07, -.22], [x, y - .01, -.22]], .032, { scan: 'plain', tint: WARM, glow: lit }, 8, true);
    if (i % 2 === 0) s.lamp({ at: [x, y - .15, .0], colour: WARM, power: 34 * lit, reach: 7.5, kind: 'room' });
  }
  if (o.tube) { s.tube([[-w + .15, h - .2, .05], [w - .15, h - .2, .05]], .018, { scan: 'plain', tint: o.tube, glow: .85 }, 6, true); s.lamp({ at: [0, h - .35, .3], colour: o.tube, power: 18, reach: 6, kind: 'sign' }); }
  for (let i = 0; i < (o.stools ?? 0); i++) s.at([-w + .5 + i * .7, 0, .62], i * 31, () => stool(s));
}

export function stool(s: Shape): void {
  const wood = p('wood-dark', [1.5, .7, .5], { wet: .5 });
  s.box([-.17, .43, -.17], [.17, .47, .17], wood, { bevel: .012 });
  for (const x of [-1, 1]) { for (const z of [-1, 1]) s.box([x * .13 - .018, 0, z * .13 - .018], [x * .13 + .018, .43, z * .13 + .018], wood, { skip: 'yY' }); s.box([x * .13 - .01, .15, -.13], [x * .13 + .01, .18, .13], wood); }
}

/** A window in a hole whose lower left corner is `at`: frame, bars, sill, and the room behind. */
export function window(s: Shape, o: { at: readonly [number, number]; wide: number; tall: number; lit: number; room: number; panes?: number; sill?: boolean; cage?: boolean; cool?: boolean; tint?: RGB }): void {
  const [x, y] = o.at, X = x + o.wide, Y = y + o.tall, frame = p('metal-green', o.tint ?? [1.2, 1.25, 1.15], { wet: .3, grime: .6 }), n = o.panes ?? Math.max(2, Math.round(o.wide / .6)), t = .035;
  s.pane({ at: [x, y, -.13], wide: o.wide, tall: o.tall, room: o.room, lit: o.lit });
  for (const q of [x, X - t * 1.4]) s.box([q, y, -.16], [q + t * 1.4, Y, -.07], frame, { skip: 'yY' });
  for (const q of [y, Y - t * 1.4]) s.box([x, q, -.16], [X, q + t * 1.4, -.07], frame, { skip: 'xX' });
  for (let i = 1; i < n; i++) s.box([x + o.wide * i / n - t / 2, y, -.15], [x + o.wide * i / n + t / 2, Y, -.09], frame, { skip: 'yYz' });
  s.box([x, y + o.tall * .68 - t / 2, -.15], [X, y + o.tall * .68 + t / 2, -.09], frame, { skip: 'xXz' });
  if (o.sill !== false) s.box([x - .09, y - .09, -.02], [X + .09, y, .13], p('concrete-plain', [.8, .8, .82], { wet: .9, grime: .7 }), { bevel: .015, skip: 'z' });
  if (o.cage) {
    const bar = p('metal-flaking', [.9, .8, .75], { wet: .8, grime: .5 }), d = .55, y0 = y - .1, y1 = Y + .05, rung = (h: number): void => s.tube([[x - .05, h, 0], [x - .05, h, d], [X + .05, h, d], [X + .05, h, 0]], .011, bar, 4);
    for (const h of [y0, y0 + (y1 - y0) / 3, y0 + (y1 - y0) * 2 / 3, y1]) rung(h);
    const m = Math.round(o.wide / .16); for (let i = 0; i <= m; i++) { const q = x - .05 + (o.wide + .1) * i / m; s.tube([[q, y0, d], [q, y1, d]], .007, bar, 4); }
    s.box([x - .05, y0 - .015, 0], [X + .05, y0, d], p('metal-sheet', [.6, .5, .45], { wet: .8, grime: 1 }));
  }
  if (o.cool) s.at([x + o.wide * .5, y - .78, 0], 0, () => cooler(s));
}

/** The box of an air conditioner on its brackets, with its drip pipe. */
export function cooler(s: Shape): void {
  const c = p('metal-sheet', [1.15, 1.12, 1.0], { wet: .8, grime: 1 }), dark = { scan: 'plain', tint: [.03, .03, .035] as RGB };
  s.box([-.4, 0, .06], [.4, .56, .4], c, { bevel: .02 });
  s.box([-.31, .06, .4], [.17, .5, .405], dark, { skip: 'z' });
  for (let i = 0; i < 8; i++) s.box([-.31, .08 + i * .055, .4], [.17, .095 + i * .055, .42], c, { skip: 'z' });
  for (const x of [-.32, .3]) s.box([x, -.05, 0], [x + .03, 0, .42], STEEL);
  s.tube([[.32, .1, .1], [.32, -.7, .06], [.32, -1.3, .05]], .012, { scan: 'plain', tint: [.2, .2, .19] }, 5);
}

/** An awning over a front: cloth on two arms with a hanging edge, or a sheet of tin. The wall is at z = 0. */
export function awning(s: Shape, o: { wide: number; out?: number; drop?: number; tint?: RGB; tin?: boolean }): void {
  const w = o.wide / 2, out = o.out ?? 1.25, drop = o.drop ?? .5, n = o.tin ? 1 : Math.max(2, Math.round(o.wide / .8)), paint = o.tin ? p('metal-sheet', o.tint ?? [.7, .6, .55], { wet: 1, grime: .8 }) : p('plaster-pink', o.tint ?? [.75, .25, .2], { wet: 1, grime: .5 });
  // cloth sags a little between its ribs, so its top is drawn in strips
  // (two strips share the edge between them, or the lamps above shine through a slit)
  const sag = (i: number, t: number): number => o.tin ? 0 : -Math.sin(t * Math.PI) * .05 * (i % 2 ? 1 : .6);
  for (let i = 0; i < n; i++) for (let j = 0; j < (o.tin ? 1 : 3); j++) {
    const m = o.tin ? 1 : 3, x0 = -w + o.wide * i / n, x1 = -w + o.wide * (i + 1) / n, t0 = j / m, t1 = (j + 1) / m, y = (t: number, e: number): number => -drop * t + sag(e, t), a: V3 = [x0, y(t1, i), out * t1], b: V3 = [x1, y(t1, i + 1), out * t1], c: V3 = [x1, y(t0, i + 1), out * t0], d: V3 = [x0, y(t0, i), out * t0];
    s.quad(a, b, c, d, paint, { u0: x0, v0: -t1 * out, top: 9, base: 9 });
    s.quad([x1, b[1] - .012, b[2]], [x0, a[1] - .012, a[2]], [x0, d[1] - .012, d[2]], [x1, c[1] - .012, c[2]], { ...paint, wet: 0, glow: o.tin ? 0 : .006 }, { top: 9, base: 9 });
  }
  if (!o.tin) for (let i = 0; i < n * 2; i++) { const x0 = -w + o.wide * i / n / 2, x1 = x0 + o.wide / n / 2; // the hanging edge, in scallops
    s.quad([x0 + .02, -drop - .2, out + .015], [x1 - .02, -drop - .2, out + .015], [x1, -drop, out], [x0, -drop, out], paint); s.quad([x1 - .02, -drop - .2, out], [x0 + .02, -drop - .2, out], [x0, -drop, out - .01], [x1, -drop, out - .01], paint); }
  for (const x of [-w + .04, w - .04]) { s.tube([[x, -.02, 0], [x, -drop - .02, out]], .016, STEEL, 6); s.tube([[x, -drop - .55, .0], [x, -drop - .03, out * .9]], .014, STEEL, 6); }
  s.tube([[-w, -drop - .02, out], [w, -drop - .02, out]], .016, STEEL, 6);
}

type Bent = Record<string, readonly (readonly (readonly [number, number])[])[]>;
const strokes = neon as unknown as Bent, rings = outline as unknown as Bent;

/** A neon sign: a steel box, and in front of it the characters bent in glass tube, once in white fire and with a border. */
export function neonSign(s: Shape, text: string, o: { size: number; colour: RGB; edge?: RGB; upright?: boolean; both?: boolean; power?: number; glow?: number; /** what the box behind the tubes wears */ board?: Paint; /** metres the tubes stand off it */ stand?: number; /** bent round the edge of a bold letter, where neon.py has traced one, and no border */ round?: boolean; /** of those tubes: 8, fewer for a sign high up or on a phone */ sides?: number }): { wide: number; tall: number } {
  const chars = [...text], z = o.size, pad = z * (o.round ? .1 : .2), wide = (o.upright ? z : z * chars.length) + pad * 2, tall = (o.upright ? z * chars.length : z) + pad * 2, glow = o.glow ?? .8;
  const tube: Paint = { scan: 'plain', tint: o.colour, glow }, rim: Paint = { scan: 'plain', tint: o.edge ?? o.colour, glow: glow * .8 }, r = Math.max(.012, z * (z > 1.2 ? .024 : .021)), d = .13;
  s.box([-wide / 2, 0, -d], [wide / 2, tall, d], o.board ?? p('metal-flaking', [.36, .33, .35], { wet: .8, grime: .6 }), { bevel: .02 });
  // (a painted board has a steel frame round it)
  if (o.board) for (const side of [-1, 1]) { s.box([side * wide / 2 - .05, -.05, -d - .02], [side * wide / 2 + .05, tall + .05, d + .05], STEEL, { bevel: .012 }); const y = side > 0 ? tall : 0; s.box([-wide / 2, y - .05, -d - .02], [wide / 2, y + .05, d + .05], STEEL, { bevel: .012 }); }
  for (const side of o.both ? [0, 180] : [0]) s.at([0, 0, 0], side, () => {
    const f = d + r + (o.stand ?? .02), m = pad * .36;
    if (!o.round) s.tube([[-wide / 2 + m, m, f], [wide / 2 - m, m, f], [wide / 2 - m, tall - m, f], [-wide / 2 + m, tall - m, f], [-wide / 2 + m, m, f]], r * .72, rim, 5);
    chars.forEach((char, i) => {
      const ox = o.upright ? -z / 2 : -wide / 2 + pad + i * z, oy = o.upright ? tall - pad - (i + 1) * z : pad;
      const edge = o.round ? rings[char] : undefined;
      if (edge) { for (const ring of edge) { const at = ring.map(([x, y]): V3 => [ox + x * z, oy + y * z, f]); s.tube(at, z * .0115, { ...tube, glow }, o.sides ?? 8); // and the clips that hold the glass
        for (let q = 0; q < at.length; q += 14) s.tube([[at[q][0], at[q][1], d], at[q]], .009, STEEL, 4); } return; }
      const lines = strokes[char]; if (!lines) throw new Error(`${char} has not been bent: add its word to words.json and run tools/look/neon.py`);
      for (const run of lines) s.tube(run.map(([x, y]) => [ox + x * z, oy + y * z, f]), r, tube, z > 1.2 ? 10 : 6, true);
    });
    s.lamp({ at: [0, tall / 2, d + .7], colour: o.colour, power: (o.power ?? 30) * Math.sqrt(wide * tall), reach: 6 + Math.max(wide, tall) * 2.2, kind: 'sign' });
  });
  return { wide, tall };
}

/** One great character in tube before a painted board, on steel brackets, turned towards those who walk up the street.
 *  The wall is at z = 0. `turn`: degrees away from the wall, 90 is square to it. Plus turns its face to the left. */
export function hangSign(s: Shape, text: string, o: { size: number; colour: RGB; edge?: RGB; power?: number; /** metres from the wall to the middle of the sign */ off?: number; turn?: number; board?: Paint; /** as neonSign */ sides?: number }): void {
  const wide = o.size * 1.2, tall = o.size * ([...text].length + .2), off = o.off ?? wide / 2 + .3, turn = o.turn ?? 90, dir = turn * Math.PI / 180, far = off + Math.abs(Math.sin(dir)) * wide * .42;
  s.at([0, 0, off], -turn, () => { neonSign(s, text, { size: o.size, colour: o.colour, edge: o.edge, upright: true, both: Math.abs(turn) > 80, power: o.power ?? 15, glow: .62, round: true, sides: o.sides, board: o.board ?? p('wood-planks', [.5, .2, .16], { wet: .9, grime: 1 }), stand: .1 }); });
  for (const y of [.12, tall - .12]) for (const x of [-.5, .5]) s.tube([[x * wide * .7, y, 0], [x * wide * .5 * Math.cos(dir), y, far - .1]], .032, STEEL, 6);
  for (const x of [-.6, .6]) s.tube([[x, tall + .9, 0], [x * .4, tall, off]], .01, STEEL, 4);
}

/** A balcony on the wall at z = 0: a slab, rails or a low wall, and what people keep on it. */
export function balcony(s: Shape, o: { wide: number; out?: number; kind?: 'rail' | 'wall' | 'cage'; plants?: number; seed?: number }): void {
  const w = o.wide / 2, d = o.out ?? .95, kind = o.kind ?? 'rail', bar = p('metal-flaking', [.85, .8, .78], { wet: .9, grime: .5 }), edge: V3[] = [[-w + .04, 0, 0], [-w + .04, 0, d - .05], [w - .04, 0, d - .05], [w - .04, 0, 0]];
  s.box([-w, -.16, 0], [w, 0, d], CAST, { bevel: .02, skip: 'z' });
  for (const x of [-w + .2, w - .2]) s.tube([[x, -.75, .02], [x, -.17, d * .7]], .03, STEEL, 5);
  if (kind === 'wall') { for (const q of [[[-w, 0, d - .1], [w, .95, d]], [[-w, 0, 0], [-w + .1, .95, d - .1]], [[w - .1, 0, 0], [w, .95, d - .1]]] as const) s.box(q[0], q[1], p('plaster-mossy', [.62, .66, .66], { wet: .9, grime: 1 }), { skip: 'y' }); }
  else {
    const high = kind === 'cage' ? 2.25 : 1.02, rung = (y: number, r: number): void => s.tube(edge.map(([x, , z]) => [x, y, z] as V3), r, bar, 5);
    rung(high, .02); rung(1.02, .02); rung(.08, .012); if (kind === 'cage') rung(1.65, .01);
    const n = Math.round(o.wide / .15); for (let i = 0; i <= n; i++) { const x = -w + .04 + (o.wide - .08) * i / n; s.tube([[x, .02, d - .05], [x, high, d - .05]], .008, bar, 4); }
    for (const x of [-w + .04, w - .04]) for (let z = .15; z < d - .1; z += .16) s.tube([[x, .02, z], [x, high, z]], .008, bar, 4);
    if (kind === 'cage') s.box([-w - .1, 2.28, 0], [w + .1, 2.32, d + .15], p('roof-tin', [1.1, 1.2, 1.3], { wet: 1, grime: .8 }));
  }
  for (let i = 0, n = o.plants ?? 0; i < n; i++) s.at([-w + .3 + (o.wide - .6) * (n > 1 ? i / (n - 1) : .5), kind === 'wall' ? .95 : .02, d - .22], i * 70, () => plant(s, { size: .32 + ((i * 37 + (o.seed ?? 0)) % 10) * .03, seed: i + (o.seed ?? 0) }));
}

/** A pot with long leaves that bend under their own weight. */
export function plant(s: Shape, o: { size?: number; seed?: number; pot?: boolean } = {}): void {
  const z = o.size ?? .4, n = 13, noise = (i: number): number => Math.abs(Math.sin((i + 1) * 91.7 + (o.seed ?? 0) * 33.1) * 4137) % 1, foot = o.pot === false ? 0 : z * .55;
  if (foot) s.tube([[0, 0, 0], [0, foot, 0]], z * .34, p('tile-brown', [.9, .55, .45], { wet: .6, grime: .6 }), 9, true);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + noise(i), long = z * (.9 + noise(i + 50) * .9), lift = .75 + noise(i + 9) * .7, w = z * .09, c = Math.cos(a), q = Math.sin(a), green: Paint = { scan: 'plain', tint: [.035 + noise(i + 3) * .04, .09 + noise(i + 4) * .07, .03], wet: .55 };
    const at = (t: number): V3 => [c * long * t * .75, foot + long * (lift * t - t * t * .85), q * long * t * .75], side = (k: number, t: number): V3 => { const m = at(t), g = k * w * Math.sin(Math.min(1, t * 1.05 + .12) * Math.PI); return [m[0] - q * g, m[1], m[2] + c * g]; };
    for (let j = 0; j < 4; j++) { const t0 = j / 4, t1 = (j + 1) / 4; s.quad(side(-1, t0), side(1, t0), side(1, t1), side(-1, t1), green); s.quad(side(1, t0), side(-1, t0), side(-1, t1), side(1, t1), green); }
  }
}

/** A board with a word of src/look/signs.ts, lying or upright: painted (glow 0) or a lit box. Its lower middle is the origin. */
export function signBoard(s: Shape, id: string, o: { wide: number; tall: number; glow?: number; both?: boolean; light?: RGB }): void {
  const w = o.wide / 2;
  s.box([-w - .04, -.04, -.09], [w + .04, o.tall + .04, .09], STEEL, { bevel: .015 });
  for (const side of o.both ? [0, 180] : [0]) s.at([0, 0, 0], side, () => { s.board({ id, at: [-w, 0, .095], wide: o.wide, tall: o.tall, glow: o.glow ?? 0 });
    if (o.glow) s.lamp({ at: [0, o.tall / 2, .7], colour: o.light ?? [1, .85, .65], power: 22 * o.glow * Math.sqrt(o.wide * o.tall), reach: 6, kind: 'sign' }); });
}

/** A paper lantern on its string: brightest where its flame is, deeper and redder towards both ends, and a bamboo rib every few centimetres. (All of one brightness it was a flat disc) */
export function lantern(s: Shape, o: { size?: number; colour?: RGB } = {}): void {
  const z = o.size ?? .3, c = o.colour ?? [1, .2, .08], ring = (y: number): number => Math.sqrt(Math.max(.12, 1 - y * y)) * z, n = 18;
  for (let j = 0; j < 9; j++) for (const [y0, y1, rib] of [[-.9 + j * .2, -.865 + j * .2, true], [-.865 + j * .2, -.7 + j * .2, false]] as const) {
    const near = Math.max(.25, 1.12 - .8 * Math.abs((y0 + y1) / 2 + .18) ** 1.3) * (rib ? .45 : 1), paint: Paint = { scan: 'plain', tint: [c[0], c[1] * (.5 + .5 * near), c[2] * (.35 + .65 * near)], glow: .13 * near };
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, q = (g: number, y: number): V3 => { const r = ring(y) * (rib ? .985 : 1); return [Math.cos(g) * r, y * z * .85, Math.sin(g) * r]; }; s.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), paint); }
  }
  for (const y of [-.9, .9]) s.tube([[0, y * z * .85 - .025, 0], [0, y * z * .85 + .025, 0]], ring(y) + .01, p('wood-dark', [.5, .4, .3]), 10, true);
  s.tube([[0, z * .8, 0], [0, z * 2.4, 0]], .006, DARK, 4); s.lamp({ at: [0, -z, 0], colour: c, power: 7, reach: 4, kind: 'lamp' });
}

/** A run of pipes up a wall with their clamps. */
export function pipes(s: Shape, o: { from: number; to: number; count?: number; radius?: number; paint?: Paint; /** where its brackets go, if not into `s` */ small?: Shape }): void {
  const r = o.radius ?? .06, n = o.count ?? 2, paint = o.paint ?? p('metal-flaking', [.9, .85, .8], { wet: .9, grime: .7 });
  for (let i = 0; i < n; i++) { const x = i * r * 3.2, q = r * (1 - (i % 3) * .18); s.tube([[x, o.from, r + .05], [x, o.to, r + .05]], q, paint, 10, true); for (let y = o.from + .8; y < o.to; y += 2.1) (o.small ?? s).box([x - q - .02, y, 0], [x + q + .02, y + .05, r * 2 + .07], STEEL, { bevel: .008 }); }
}
