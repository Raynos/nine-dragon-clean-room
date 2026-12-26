// Great sheets of old canvas between four points: sails over a gorge, a roof over a deck. Sewn together out of pieces of about 3.6 m, no two of
// one age, pulled into folds at the corners it is tied by, hanging deep in the middle, its edges drawn in between the ties. It goes into the
// awnings' `Green` (awning.ts, `awningMaterial`): the same painted cloths, stains, creases and light that comes through, and no draw of its own.
//
//   canvas(green, shape, [a, b, c, d], { seed, sag: 1.9, tint: [.44, .17, .1], fine: .5 });     the hem, the seams' cords and the eyelets go into `shape`
//
// Triangles: 2 for every `fine` x `fine` metres, and about 300 for the hem. Folds finer than that are in its normals.
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../parts/shape';
import type { Green, RGB } from './green';

export interface Canvas {
  seed: number; /** m it hangs through in its middle */ sag: number; /** the colour one would see in white light, linear */ tint: RGB;
  /** m between two points of its mesh */ fine?: number; /** it lies over so many bays from a-d to b-c and hangs between their bars */ bays?: number; /** how far its edges are drawn in, a part of its size */ drawn?: number;
}
/** where each painted cloth begins on the sheet (awnings.webp), and its mean colour, linear */
const CLOTHS = { red: { at: [0, 0], mean: [.44, .308, .274] }, teal: { at: [.5, 0], mean: [.303, .36, .352] }, dark: { at: [.5, .5], mean: [.117, .174, .146] } } as const;
/** What a piece shows of its cloth: so much of its width, and where that may begin. Whole stripes only, so that they run on over the seams; and few of them, so that one is 25 to 35 cm wide
 *  on the sail and doesn't shimmer from afar. Of its height the upper part: below it the sheet has a seam, and black corners */
const CUTS = { red: { wide: .6, from: [.05, .15, .25, .35] }, teal: { wide: .5045, from: [.0361, .1086, .1811, .2536, .3261, .3986, .4711] }, dark: { wide: .6, from: [.01, .09, .17, .25, .33, .39] } } as const, HIGH = .66, LOW = .01;
/** the three patches on the sheet of wear (wear.webp; tools/look/green/wear.py has the same corners), in parts of its width and height from above; and the corner that is black with mould */
const PATCHES = [[[.272, .09], [.384, .115], [.368, .287], [.252, .266]], [[.081, .735], [.177, .724], [.178, .866], [.082, .873]], [[.798, .701], [.904, .672], [.924, .825], [.812, .859]]] as const, MOULD = [0, .14] as const;
/** `own` picks the part of the wear (leaf-material.ts, the same numbers there): one byte. Where on the sheet of wear the place `p` of a cloth, 0 to 1 across, comes to lie */
const mirrored = (own: number): 1 | -1 => ((own * 5.3) % 1 >= .5 ? 1 : -1), wearAt = (p: number, own: number): number => { const x = p * .92 * mirrored(own) + own * 7.31, n = Math.floor(x); /* (every other time it lies the other way round: MirroredRepeatWrapping) */ return n % 2 ? 1 - (x - n) : x - n; };
const meets = (from: number, wide: number, own: number, [a, b]: readonly [number, number]): boolean => { for (let i = 0; i <= 24; i++) { const x = wearAt(from + wide * i / 24, own); if (x > a && x < b) return true; } return false; };
/** all bytes with which a piece that begins at `from` shows no patch and little mould, and isn't stained too hard */
const quiet = (from: number, wide: number): number[] => Array.from({ length: 256 }, (_, i) => i / 255).filter((own) => (own * 3.7) % 1 < .75 && !meets(from, wide, own, [.24, .395]) && !meets(from, wide, own, MOULD));
/** what the awnings' material takes off a cloth's colour */ const TAKES = .76;
/** in the channel an awning leaves at 1: the material lets less light through such cloth, and paler (leaf-material.ts) */ const HEAVY = .5;
const PIECE = 3.6, CORD: Paint = { scan: 'plain', tint: [.16, .13, .09], wet: .2, grime: .6 }, RING: Paint = { scan: 'plain', tint: [.3, .24, .14], wet: .5, metal: .7 };

/** red cloth is the striped red one, dark cloth the tarpaulin as far as dye can make it (twice its own colour), everything between the blue striped one, dyed over */
export const clothFor = (t: RGB): keyof typeof CLOTHS => (t[0] > 1.55 * t[1] ? 'red' : t.every((v, i) => v <= 2 * TAKES * CLOTHS.dark.mean[i]!) ? 'dark' : 'teal');
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = (a: V3): number => Math.hypot(a[0], a[1], a[2]);

/** how it lies: u from a to b, v from a to d, both 0 to 1. `mesh`: m between two points of what is drawn. A fold shorter than three of those would be a zigzag, and its stripes too: there it is laid flatter, and only the
 *  normals still have it whole */
export function lies([a, b, c, d]: readonly [V3, V3, V3, V3], o: Canvas, mesh = 0): (u: number, v: number) => V3 {
  const r = (k: number): number => hash2(o.seed * 7 + 311, k), W = (long(sub(b, a)) + long(sub(c, d))) / 2, D = (long(sub(d, a)) + long(sub(c, b))) / 2, drawn = o.drawn ?? .06, bays = o.bays ?? 1, reach = Math.max(1.2, Math.min(W, D) * .15), deep = Math.min(.2, .02 * Math.min(W, D));
  /** folds run out from each corner like the ribs of a fan, deepest some way from it, farther on a larger sheet */
  const fan = (x: number, y: number, k: number): number => { const far = Math.hypot(x, y); if (far < 1e-3) return 0; const way = Math.atan2(y, x), n = (Math.min(W, D) < 9 ? 3 : 5) + Math.floor(r(k) * 3); return deep * (mesh ? Math.min(1, Math.PI * far / n / (3 * mesh)) : 1) * Math.sin(way * n * 2 + r(k + 9) * 6.28) * Math.sin(2 * way) * (far / reach) * Math.exp(1 - far / reach); };
  const [p1, p2, p3] = [r(20) * 6.28, r(21) * 6.28, r(22) * 6.28];
  return (u, v) => {
    // the edges are drawn in, most in their middle, and nothing at the corners
    const eu = 4 * v * (1 - v), ev = 4 * u * (1 - u), U = u + drawn * eu * (1 - 2 * u), V = v + drawn * ev * (1 - 2 * v), m = (k: 0 | 1 | 2): number => (a[k] * (1 - U) + b[k] * U) * (1 - V) + (d[k] * (1 - U) + c[k] * U) * V;
    const x = u * W, y = v * D, hang = bays > 1 ? o.sag * Math.abs(Math.sin(Math.PI * bays * u)) ** 1.3 * (.35 + .65 * Math.sin(Math.PI * v)) : o.sag * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const folds = fan(x, y, 1) + fan(W - x, y, 2) + fan(W - x, D - y, 3) + fan(x, D - y, 4), slack = (.035 * Math.sin(x * 1.1 + y * .5 + p1) + .022 * Math.sin(y * 1.9 - x * .7 + p2) + .01 * Math.sin(x * 4.3 + y * 1.3 + p3)) * Math.min(1, W / 6);
    return [m(0), m(1) - hang + folds + slack, m(2)];
  };
}

export function canvas(g: Green, s: Shape, q: readonly [V3, V3, V3, V3], o: Canvas): void {
  const fine = o.fine ?? .8, at = lies(q, o, fine), whole = lies(q, o), r = (k: number): number => hash2(o.seed * 13 + 97, k), W = long(sub(q[1], q[0])), D = long(sub(q[3], q[0])), cloth = CLOTHS[clothFor(o.tint)];
  const dye = o.tint.map((t, i) => Math.min(2, t / cloth.mean[i]! / TAKES)) as unknown as RGB, across = Math.max(1, Math.round(W / PIECE)), down = Math.max(1, Math.round(D / PIECE)), n = Math.max(2, Math.ceil(W / across / fine)), m = Math.max(2, Math.ceil(D / down / fine));
  const up = ((): number => { const [x, , z] = sub(at(.6, .5), at(.5, .5)), [p, , w] = sub(at(.5, .6), at(.5, .5)); return x * w - z * p > 0 ? 1 : -1; })();
  // folds finer than its mesh are in the normals: they are measured over 5 cm
  const normal = (u: number, v: number): V3 => { const du = .05 / W, dv = .05 / D, e = sub(whole(u + du, v), whole(u - du, v)), f = sub(whole(u, v + dv), whole(u, v - dv)), x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0], l = (Math.hypot(x, y, z) || 1) * (y < 0 ? -1 : 1); return [x / l, y / l, z / l]; };
  const cut = CUTS[clothFor(o.tint)], owns = new Map(cut.from.map((x) => [x, quiet(x, cut.wide)]));
  for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) {
    // a piece: its own shade and its own part of the stained sheet, now and then upside down
    const k = i * 31 + j, worn = .86 + r(k) * .28, turn = r(k + 500) < .5, warm = .95 + r(k + 900) * .1, ids: number[][] = [], from = cut.from[Math.floor(r(k + 300) * cut.from.length)]!, may = owns.get(from)!, own = may[Math.floor(r(k + 700) * may.length)] ?? .06;
    for (let y = 0; y <= m; y++) ids.push(Array.from({ length: n + 1 }, (_, x) => {
      const pu = x / n, pv = y / m, u = (i + pu) / across, v = (j + pv) / down, belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * v), /* (water stands in the middle, and leaves it darker) */ dark = worn * (1 - .22 * belly ** 3), t: RGB = [dye[0] * dark * warm, dye[1] * dark, dye[2] * dark / warm];
      return g.point(at(u, v), normal(u, v), cloth.at[0] + (from + pu * cut.wide) * .5, 1 - (cloth.at[1] + (LOW + (turn ? 1 - pv : pv) * HIGH) * .5), t, .9, .5 * belly, r(1), HEAVY, own);
    }));
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const [A, B, C, E] = [ids[y]![x]!, ids[y]![x + 1]!, ids[y + 1]![x + 1]!, ids[y + 1]![x]!]; if (up > 0) { g.tri(A, E, C); g.tri(A, C, B); } else { g.tri(A, C, E); g.tri(A, B, C); } }
  }
  // Two to four patches on a large sheet, where cloth tears: along its edges and beside its seams. Each is one of the three that are painted with their stitches, on both faces of it
  const many = W * D > 45 ? 2 + Math.floor(r(60) * 3) : W * D > 14 && r(60) < .5 ? 1 : 0;
  for (let n2 = 0; n2 < many; n2++) {
    const q2 = (k: number): number => r(1000 + n2 * 20 + k), size = .5 + q2(0) * .6, in1 = size * .5 + .12 + q2(1) * .35, along = .12 + .76 * ((n2 + q2(2)) / many), side = n2 % 3, seam = Math.max(1, Math.floor(q2(3) * across)) / across + (q2(4) - .5) * .5 / W;
    const [cu, cv] = side === 0 ? [along, q2(5) < .5 ? in1 / D : 1 - in1 / D] : side === 1 && across > 1 ? [seam, along] : [q2(5) < .5 ? in1 / W : 1 - in1 / W, along], a0 = (q2(6) - .5) * .5 + (q2(7) < .5 ? Math.PI / 2 : 0), c0 = Math.cos(a0), s0 = Math.sin(a0);
    const corners = PATCHES[Math.floor(q2(8) * 3)]!, mx = corners.reduce((t, p) => t + p[0], 0) / 4, my = corners.reduce((t, p) => t + p[1], 0) / 4, on = (x: number, y: number, i: 0 | 1): number => { const e = 1.07, [p0, p1, p2, p3] = corners.map((p) => (i ? my : mx) + (p[i] - (i ? my : mx)) * e) as [number, number, number, number]; return (p0 * (1 - x) + p1 * x) * (1 - y) + (p3 * (1 - x) + p2 * x) * y; };
    // (which byte lays it whole on this cloth)
    const from = (own: number): number | undefined => [0, 1].flatMap((n) => Array.from({ length: 10 }, (_, k) => 2 * k - 2 + n)).find((n) => [0, 1].flatMap((x) => [0, 1].map((y) => lies0(on(x, y, 0), own, n))).every((p) => p > .02 && p < .98)), lies0 = (x: number, own: number, n: number): number => ((n % 2 ? n + 1 - x : n + x) - own * 7.31) * mirrored(own) / .92;
    const own = Array.from({ length: 255 }, (_, i) => ((i + Math.floor(q2(9) * 255)) % 255) / 255).find((w) => from(w) !== undefined) ?? 0, turnOf = from(own) ?? 0;
    for (const face of [1, -1]) {
      const ids: number[][] = []; for (let y = 0; y <= 3; y++) ids.push(Array.from({ length: 4 }, (_, x) => { const px = (x / 3 - .5) * size, py = (y / 3 - .5) * size, u = cu + (px * c0 - py * s0) / W, v = cv + (px * s0 + py * c0) / D, N = normal(u, v), P = at(u, v); return g.point([P[0] + N[0] * .014 * face, P[1] + N[1] * .014 * face, P[2] + N[2] * .014 * face], N, cloth.at[0] + lies0(on(x / 3, y / 3, 0), own, turnOf) * .5, 1 - (cloth.at[1] + (on(x / 3, y / 3, 1) - .03) / .94 * .5), dye, .9, .5 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v), r(1), HEAVY, own); }));
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const [A, B, C, E] = [ids[y]![x]!, ids[y]![x + 1]!, ids[y + 1]![x + 1]!, ids[y + 1]![x]!]; if (up > 0) { g.tri(A, E, C); g.tri(A, C, B); } else { g.tri(A, C, E); g.tri(A, B, C); } }
    }
  }
  // the hem: a cord sewn into its edge, which gives it a thickness; and a ring at every corner
  const edge = (f: (t: number) => V3, metres: number): void => { /* (as fine as the cloth: every light with a shadow draws all of this once more) */ const k = Math.max(3, Math.round(metres / fine)); s.tube(Array.from({ length: k + 1 }, (_, i) => f(i / k)), .017, CORD, 3); };
  edge((t) => at(t, 0), W); edge((t) => at(1, t), D); edge((t) => at(1 - t, 1), W); edge((t) => at(0, 1 - t), D);
  for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { const p = at(u, v); s.tube([[p[0], p[1] - .012, p[2]], [p[0], p[1] + .012, p[2]]], .055, RING, 6, true); }
}
/** a rope from a corner to where it is made fast, slack by its own weight */
export function guy(s: Shape, from: V3, to: V3): void { const far = long(sub(to, from)); s.tube([0, .33, .67, 1].map((t): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - Math.sin(Math.PI * t) * far * .025, from[2] + (to[2] - from[2]) * t]), .016, CORD, 3); }
