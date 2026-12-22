// Washing (row L12): shirts threaded on a pole by their sleeves or pegged up by the hem, trousers by the waist, sheets folded over.
// Every piece is one of twelve painted ones (cloth.webp), cut to its own outline, with its own folds, and it swings from where it is
// held. All of it goes into one `Green` with clothMaterial (leaf-material.ts): one draw. Poles and pegs go into the street's `Shape`.
//
// Triangles: a piece 130 to 290 across the street (near 1), 14 to 35 from about 20 m on (near 0).
import type { Shape, V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { STEEL, WOOD, between, p, wire, type Dice } from '../things/make';
import sheet from './cloth.json';
import type { Green, RGB } from './green';

export type Piece = 'shirt' | 'check' | 'vest' | 'blouse' | 'trousers' | 'dress' | 'shorts' | 'black' | 'sheet' | 'towel' | 'quilt' | 'jacket' | /** a plain white bed sheet, 1.9 by 2.1 m */ 'linen';
interface Mesh { p: number[]; t: number[] }
interface Cut { cell: number[]; wide: number; top: number[]; near: Mesh; far: Mesh }
const CUT = sheet.pieces as unknown as Record<Exclude<Piece, 'linen'>, Cut>, [tx, ty, tw, th] = CUT.towel.cell as [number, number, number, number];
// (the linen is the plain middle of the towel's painting, on a grid of many columns and few rows: its folds run straight down)
const grid = (n: number, m: number): Mesh => { const at: number[] = [], t: number[] = [], id = (i: number, j: number): number => j * (n + 1) + i; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) at.push(i / n, j / m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) t.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1)); return { p: at, t }; };
const CUTS: Record<Piece, Cut> = { ...CUT, linen: { top: CUT.quilt.top, near: grid(24, 6), far: grid(8, 2), wide: .9, cell: [tx + tw * .07, ty + th * .17, tw * .86, th * .66] } };
/** how long each is in metres, how easily the wind takes it, and how it may be hung */
const OF: Record<Piece, { long: number; light: number; by: readonly ('sleeves' | 'hem' | 'top' | 'over')[] }> = {
  shirt: { long: .74, light: .8, by: ['sleeves', 'sleeves', 'hem'] }, check: { long: .76, light: .75, by: ['sleeves', 'sleeves', 'hem'] }, blouse: { long: .62, light: .85, by: ['sleeves', 'hem'] }, vest: { long: .68, light: .9, by: ['top', 'hem'] },
  dress: { long: 1.18, light: .9, by: ['sleeves'] }, jacket: { long: .78, light: .4, by: ['sleeves'] }, trousers: { long: 1.04, light: .45, by: ['top'] }, black: { long: .98, light: .55, by: ['top'] }, shorts: { long: .46, light: .5, by: ['top'] },
  sheet: { long: 1.7, light: 1, by: ['over', 'top'] }, quilt: { long: 1.75, light: .6, by: ['over'] }, linen: { long: 2.1, light: 1, by: ['top', 'top', 'over'] }, towel: { long: .8, light: .7, by: ['top', 'over'] } };
/** what hangs together: whites with whites as often as not, and never two sheets side by side */
const LOADS: readonly (readonly Piece[])[] = [['shirt', 'dress', 'check', 'shirt', 'vest'], ['trousers', 'shirt', 'jacket', 'vest', 'shorts'], ['blouse', 'dress', 'towel', 'check', 'black'], ['sheet', 'shirt', 'blouse', 'vest', 'towel'], ['black', 'vest', 'quilt', 'shirt', 'shorts'], ['check', 'blouse', 'trousers', 'shirt', 'towel']];
/** big and white, to be seen from anywhere */
const WHITES: readonly (readonly Piece[])[] = [['linen', 'shirt', 'linen', 'dress', 'shirt'], ['shirt', 'linen', 'vest', 'shirt', 'linen'], ['linen', 'linen', 'dress', 'shirt', 'vest']];
const FADED: readonly RGB[] = [[1, 1, 1], [1, .98, .94], [.92, .95, 1], [1.02, .95, .86], [.88, .88, .88]], DYED: readonly RGB[] = [[1, 1, 1], [1.5, .82, .6], [.8, 1.15, .75], [1.25, 1.1, .8]];
const span = (piece: Piece): number => OF[piece].long * CUTS[piece].wide;

/** One piece, held at height `y` from x to x + its width, facing +z. Gives how wide it hangs. */
export function hang(c: Green, piece: Piece, at: V3, o: { seed: number; near: 0 | 1; /** 1 is life size */ size?: number; /** see Wash */ smooth?: number }): number {
  const r = dice(o.seed * 61 + 7), cut = CUTS[piece], of = OF[piece], mesh = o.near ? cut.near : cut.far, long = of.long * between(r, .92, 1.06) * (o.size ?? 1), flat = piece === 'linen' ? Math.max(.6, o.smooth ?? 0) : o.smooth ?? 0, ways = flat > .5 && of.by.includes('sleeves') ? of.by.filter((q) => q !== 'hem') : of.by, how = ways[Math.floor(r() * ways.length)]!, gather = 1 - (1 - between(r, .84, .97)) * (1 - .85 * flat), w = long * cut.wide * gather;
  const waves = Math.max(1.2, w / (between(r, .2, .34) * (1 + flat))), phase = r() * 6.28, deep = between(r, .035, .07) * Math.min(1.5, long) * (1 - .72 * flat), flip = how === 'hem', back = how === 'over' ? long * between(r, .3, .47) : 0, pegs = Math.max(1, Math.round(w / .38)), sag = (how === 'sleeves' ? .006 : between(r, .012, .035)) * (1 - .6 * flat), tilt = between(r, -.035, .035) * (1 - .7 * flat), twist = between(r, -.06, .06) * (1 - .8 * flat), beat = r(), mirror = r() < .5; // (so that the same patch is not always on the same knee)
  const dyed = piece === 'sheet' || piece === 'check' || piece === 'jacket', set = dyed ? DYED : FADED, tone = set[Math.floor(r() * r() * set.length)]!, k = between(r, .86, 1.04), tint: RGB = [tone[0] * k, tone[1] * k, tone[2] * k];
  /** the upper edge of its outline over `u`, so that sleeves can lie along the pole */
  const edge = (u: number): number => { const q = Math.min(11.999, Math.max(0, (u - .02) / .08)), i = Math.floor(q); return cut.top[i]! + (cut.top[i + 1]! - cut.top[i]!) * (q - i); };
  const place = (u: number, v: number): V3 => {
    // `d`: how far below the pole along the cloth
    let d = flip ? v * long : (1 - v) * long; if (how === 'sleeves') d = Math.max(0, d - (1 - edge(mirror ? 1 - u : u)) * long * .85);
    const behind = d < back, fall = Math.abs(d - back), t = Math.min(1, fall / long), held = Math.min(1, fall / .16), side = back ? (behind ? -.02 : .02) * held : 0;
    const fold = Math.sin(u * waves * 6.28 + phase + t * 1.1) * deep * (.3 + .9 * t) + Math.sin(u * waves * 11.3 + phase * 2) * deep * .3 * (1 - flat) * (1 - t * .5), dip = Math.abs(Math.sin(u * pegs * Math.PI)) * sag * (1 - t);
    return [at[0] + u * w + tilt * fall + Math.sin(t * 4 + phase) * .012, at[1] - fall - dip + tilt * (u - .5) * w * .7, at[2] + side + fold * (behind ? .7 : 1) + twist * (u - .5) * fall];
  };
  // linen folded over the pole: the row of points next to it lies on it
  const fold = 1 - back / long, rows = o.near ? 6 : 2, own = Math.max(1, Math.min(rows - 1, Math.round(fold * rows))) / rows, laid = (v: number): number => piece !== 'linen' || !back ? v : v <= own ? v / own * fold : fold + (v - own) / (1 - own) * (1 - fold);
  const e = .012, ids: number[] = [], cell = cut.cell;
  /** between which two points its slope is measured: never across the edge it is held by, nor across the pole */
  const slope = (v: number): readonly [number, number] => flip && v < e ? [0, 2 * e] : !flip && v > 1 - e ? [1 - 2 * e, 1] : back && Math.abs(v - 1 + back / long) < e ? [v - 2 * e, v - 1e-4] : [v - e, v + e];
  for (let i = 0; i < mesh.p.length; i += 2) {
    const side = mesh.p[i]!, u = mirror ? 1 - side : side, v = laid(mesh.p[i + 1]!), P = place(u, v), a = place(u - e, v), b = place(u + e, v), [lo, hi] = slope(v), f = place(u, lo), g = place(u, hi), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, y = [g[0] - f[0], g[1] - f[1], g[2] - f[2]] as const;
    let n: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = (Math.hypot(...n) || 1) * (flip ? -1 : 1); n = [n[0] / l, n[1] / l, n[2] / l];
    const down = Math.min(1, Math.abs(P[1] - at[1]) / Math.max(.6, long)); ids.push(c.point(P, n, cell[0]! + side * cell[2]!, cell[1]! + v * cell[3]!, tint, .75 + .25 * Math.min(1, down * 3), of.light * down ** 1.2, .1 + beat * .7 + u * .1));
  }
  const turned = mirror !== flip; for (let i = 0; i < mesh.t.length; i += 3) c.tri(ids[mesh.t[i]!]!, ids[mesh.t[i + (turned ? 2 : 1)]!]!, ids[mesh.t[i + (turned ? 1 : 2)]!]!);
  return w;
}

const peg = (s: Shape, r: Dice, x: number, y: number, z: number): void => s.at([x, y, z], between(r, -12, 12), () => s.box([-.006, -.045, -.012], [.006, .02, .012], WOOD));
/** a load of washing from x0 to x1, one piece close to the next; `at` gives the height of what holds it */
function load(c: Green, s: Shape | null, r: Dice, seed: number, x0: number, x1: number, z: number, at: (x: number) => number, o: Wash, row = 0): void {
  const { near, size = 1, smooth } = o, sets = o.only === 'whites' ? WHITES : LOADS, drawn = sets[(Math.floor(r() * sets.length) + row * 3) % sets.length]!, pieces = o.only && o.only !== 'whites' && o.only.length ? o.only : drawn, many = pieces.length, first = Math.floor(r() * 5); let x = x0;
  for (let i = 0; i < 40; i++) {
    const piece = pieces[(first + i) % many]!, w = span(piece) * size * .92; if (x + w > x1) { if (x1 - x < .5 || i > 8) break; continue; }
    const wide = hang(c, piece, [x, at(x + w / 2), z], { seed: seed * 13 + i, near, size, smooth }); if (near && s) for (const q of [.06, .94]) peg(s, r, x + wide * q, at(x + wide * q), z);
    x += wide + (r() < .2 ? between(r, .15, .4) : between(r, -.05, .06));
  }
}
export interface Wash { seed: number; near: 0 | 1; /** 'whites': bed linen, shirts and nightgowns; or the pieces themselves, one after the other */ only?: 'whites' | readonly Piece[]; /** 1 is life size */ size?: number; /** 0 to 1: how straight and flat it hangs. 0: gathered and tossed. 1: smooth, shirts by their sleeves only, as on a still morning */ smooth?: number }
/** Washing on bamboo poles that stand out from a wall on iron arms. The origin is on the wall, in the middle; it hangs 1.8 m at most. */
export function poles(c: Green, s: Shape | null, o: Wash & { wide: number; out?: number; rows?: number }): void {
  const r = dice(o.seed * 29 + 3), out = o.out ?? between(r, .7, 1.15), w = o.wide / 2, rows = o.rows ?? (r() < .55 ? 2 : 1), cane = p('wood-planks', [1.9, 1.6, .9], { wet: .2 }), sides = o.near ? 5 : 3;
  if (s) for (const x of [-w * .85, w * .85]) { s.tube([[x, .03, 0], [x, .0, out + .08]], o.near ? .012 : .02, STEEL, sides); if (o.near) s.tube([[x, -.45, 0], [x, -.02, out * .75]], .01, STEEL, 4); }
  for (let j = 0; j < rows; j++) { const z = out - j * .42, lean = between(r, -.05, .05), high = (x: number): number => .03 + lean * x / w; s?.tube([[-w - .2, high(-w - .2), z], [w + .25, high(w + .25), z]], .015, cane, sides); load(c, s, r, o.seed + j * 50, -w + between(r, 0, .2), w, z, high, o, j); }
}
/** Washing on a line from a to b, right across a street, with a dip in it. */
export function line(c: Green, s: Shape | null, a: V3, b: V3, o: Wash): void {
  const r = dice(o.seed * 31 + 5), dx = b[0] - a[0], dz = b[2] - a[2], long = Math.hypot(dx, dz), sag = long * .05, turn = Math.atan2(-dz, dx) * 180 / Math.PI, high = (x: number): number => (b[1] - a[1]) * x / long - Math.sin(Math.min(1, x / long) * Math.PI) * sag;
  if (s) wire(s, a, b, sag, o.near ? .005 : .01, undefined, o.near ? 9 : 5); const draw = (): void => { let x = between(r, .3, .9), n = 0; while (x < long - 1.2) { const to = Math.min(long - .3, x + between(r, 1.4, 3) * (o.only ? 1.8 * (o.size ?? 1) : 1)); load(c, s, r, o.seed + Math.round(x * 10), x, to, 0, high, o, n++); x = to + between(r, .1, .8); } };
  c.at(a, turn, () => { if (s) s.at(a, turn, draw); else draw(); });
}
