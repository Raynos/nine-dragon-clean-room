// Market awnings (row L12): one sheet of old canvas from the wall over a bar in front, and its edge hanging down. Folds run into it from
// where it is tied and die out, it sags between its poles, and the hanging edge falls in uneven lobes. Four painted cloths on one sheet
// (awnings.webp, tools/look/green/awnings.py); all awnings of a place are one `Green` with `awningMaterial`: one draw.
//
//   c.at(where, turn, () => awning(c, o)); s.at(where, turn, () => awningFrame(s, { ...o, high: where[1] }));
//
// The origin is the middle of its upper edge at the wall, +z the street. Triangles: near 2 (under 8 m) 10,368, near 1 2,496, near 0 840.
import { freeCanvas } from '../../core/canvas-roof';
import type { Shape, V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { between, dyed, p, type RGB } from '../things/make';
import type { Green } from './green';

export type AwningCloth = 'red' | 'teal' | 'rose';
export interface Awning { seed: number; /** 2 to 5 m */ wide: number; /** 1.5 to 3 m from the wall */ out: number; cloth: AwningCloth; /** what hangs in front: the same cloth, or a piece of dark tarpaulin sewn on */ side?: 'same' | 'dark'; /** braced for a person to stand on */ taut?: boolean; near: 0 | 1 | 2 }
/** columns, then rows of the top, round the bar and down the hanging edge */
const GRID = [[28, 10, 2, 3], [48, 18, 3, 5], [96, 40, 5, 9]] as const;
/** where each cloth begins on the sheet, and where its seam is: the top of the picture is the wall */
const CELL: Record<AwningCloth | 'side', readonly [number, number]> = { red: [0, 0], teal: [.5, 0], rose: [0, .5], side: [.5, .5] }, SEAM = .85, IN = .002;
const BAR = .028, smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Fold { x: number; from: 'front' | 'wall' | -1 | 1; long: number; deep: number; wide: number; drift: number; bend: number }
interface Lobe { x0: number; x1: number; long: number; curl: number }
/** How it lies. `bar(u)` is the middle of the bar in front; `top(u, v)` the cloth, v from the bar (0) to the wall (1); `hang(u, s)` its edge, s from the bar down */
export function lieOf(o: Awning): { ties: number[]; lobes: Lobe[]; bar(u: number): V3; rest(u: number, v: number): number; crease(x: number, v: number): number; top(u: number, v: number): V3; round(u: number, r: number): V3; hang(u: number, s: number): V3 } {
  const r = dice(o.seed * 19 + 3), W = o.wide, D = o.out, taut = o.taut || o.near === 2, dark = o.side === 'dark', drop = D * between(r, .26, .38), tight = taut ? .42 : 1, lean = between(r, -.11, .11) * tight, sag = taut ? between(r, .05, .08) : between(r, .15, .27), slack = between(r, .035, .08) * tight * .5 * (taut ? 1 : 2), stands = W > 3.1 ? 2 : 1, bays = Math.max(2, Math.round(W / 1.3)), step = W / GRID[o.near][0], way = r() * 6, bow = between(r, .05, .12);
  const ties: number[] = [0]; for (let i = 1, n = Math.round(W * 2); i < n; i++) ties.push(i / n + between(r, -.28, .28) / n); ties.push(1);
  const folds: Fold[] = [], add = (x: number, from: Fold['from'], long: number, k = 1): void => { folds.push({ x, from, long, deep: between(r, .035, .085) * k * tight * (r() < .72 ? 1 : -1), wide: Math.max(step * 1.15, between(r, .05, .1)), drift: between(r, -.2, .2), bend: between(r, -.08, .08) }); };
  const pickTie = (): number => (ties[Math.floor(r() * ties.length)]! - .5) * W; for (let i = 0, n = Math.round(W * 1.7); i < n; i++) add(pickTie(), 'front', between(r, .35, 1.25) * D); for (let i = 0, n = Math.round(W * 1.1); i < n; i++) add(pickTie(), 'wall', between(r, .3, 1.1) * D); for (const e of [-1, 1] as const) add(between(r, .1, .8) * D, e, between(r, .4, 1.1), .7);
  // the long ones: pulled from a tie at the wall right down to one at the bar, a ridge with a hollow on either side
  for (let i = 0, n = Math.round(W * 1.3); i < n; i++) { const x = ((i + between(r, .2, .8)) / n - .5) * W; folds.push({ x, from: 'front', long: D * between(r, 1.5, 2.4), deep: between(r, .055, .115) * tight * (r() < .8 ? 1 : -1), wide: Math.max(step * 1.2, between(r, .075, .13)), drift: between(r, -.13, .13), bend: between(r, -.12, .12) }); }
  const crease = (x: number, v: number): number => { let y = 0; for (const f of folds) { const side = f.from === -1 || f.from === 1, front = f.from === 'front', t = side ? (f.from === -1 ? x + W / 2 : W / 2 - x) : front ? v * D : (1 - v) * D, at = side ? v * D : x; if (t < 0 || t > f.long) continue; const q = (at - f.x - f.drift * t - f.bend * Math.sin(Math.PI * t / f.long)) / (f.wide + .03 * t); if (Math.abs(q) > 3.6) continue; y += f.deep * (1 - q * q) * Math.exp(-.5 * q * q) * smooth(0, .14, t) * (1 - smooth(f.long * .5, f.long, t)); } y *= smooth(-.05, .14, v * D) * smooth(0, .12, (1 - v) * D); return .13 * Math.tanh(y / .13); };
  const rest = (u: number, v: number): number => -(1 - v) * (drop + slack * Math.sin(Math.PI * stands * u) ** 2) + lean * (u - .5) * (1 - v) - 4 * v * (1 - v) * sag * (.42 + .58 * Math.sin(Math.PI * bays * u) ** 2);
  // where it is tied it is gathered and lies thicker on the bar; between two ties it slips down a little
  const bunch = (u: number): number => { let k = 0; for (const t of ties) k = Math.max(k, 1 - Math.abs(u - t) * W / .11); return .022 * smooth(0, 1, k); }, R = (u: number): number => BAR + .006 + bunch(u), bar = (u: number): V3 => [(u - .5) * W, rest(u, 0) - BAR - .006, D];
  const edge = (u: number): number => { const d = Math.min(u, 1 - u) * W; return Math.max(0, 1 - d / .2) ** 2 * .12; };
  const top = (u: number, v: number): V3 => { const x = (u - .5) * W, lip = 1 - smooth(0, .08, v * D); const free = (1 - lip) * smooth(0, .3, (1 - v) * D), pull = bow * 4 * v * (1 - v) + .012 * Math.sin(v * 19 + way) * free; return [x * (1 - pull * Math.abs(2 * u - 1) ** 3 / (W / 2)), rest(u, v) + .055 * smooth(.25, 0, (1 - v) * D) + crease(x, v) + bunch(u) * lip - edge(u) * free * (1 + .5 * Math.sin(v * 13 + way * 2)), D * (1 - v)]; };
  const round = (u: number, k: number): V3 => { const b = bar(u), a = k * Math.PI / 2, q = R(u); return [b[0], b[1] + q * Math.cos(a), b[2] + q * Math.sin(a)]; };
  const lobes: Lobe[] = []; { const n = Math.round(W * (dark ? 1.6 : 2.2)), cuts = Array.from({ length: n + 1 }, (_, i) => (i + (i && i < n ? between(r, -.25, .25) : 0)) / n), base = dark ? between(r, .4, .46) : between(r, .23, .3); for (let i = 0; i < n; i++) lobes.push({ x0: cuts[i]!, x1: cuts[i + 1]!, long: base + (dark ? between(r, -.04, .07) : between(r, .03, .17)), curl: between(r, .04, .15) * (r() < .5 ? -1 : 1) }); if (!dark) for (let i = 0; i < n; i++) if (r() < .12) lobes[i]!.long += .08; }
  const cut = dark ? .02 : .13; /** how much shorter it is between two lobes */
  const hang = (u: number, s: number): V3 => { const i = Math.max(0, lobes.findIndex((l) => u <= l.x1 + 1e-9)), l = lobes[i]!, before = lobes[i - 1] ?? l, after = lobes[i + 1] ?? l, q = (u - l.x0) / (l.x1 - l.x0), b = Math.sin(Math.PI * Math.min(1, Math.max(0, q))), lobe = b ** .8, foot = (q < .5 ? (before.long + l.long) / 2 : (after.long + l.long) / 2) - cut, H = foot + (l.long - foot) * lobe + .011 * Math.sin(31 * u * W / 3.9 + way) + .007 * Math.sin(83 * u + way), e = round(u, 1);
    return [e[0] + .012 * s * s * Math.sin(43 * u + way), e[1] - H * s + Math.abs(l.curl) * .3 * s ** 4 * lobe, e[2] + (dark ? .035 : .05) * Math.sin(2 * Math.PI * (i + q) + way) * smooth(0, .6, s) * (.35 + .65 * s) + l.curl * s ** 3 * lobe + .012 * Math.sin(u * W * 17 + way) * s]; };
  return { ties, lobes, bar, rest, crease, top, round, hang };
}

/** The two slopes under a braced stall, from the ridge out to the hem.
 * The walking surface and the cloth drawn over it share these heights. */
export function rafters(lie: ReturnType<typeof lieOf>): readonly [number, number, number] {
  return [.02, (lie.rest(.125, .5) + lie.rest(.875, .5)) / 2, (lie.rest(.25, 0) + lie.rest(.75, 0)) / 2];
}

export function awning(c: Green, o: Awning): void {
  const [cols, tops, rounds, hangs] = GRID[o.near], r = dice(o.seed * 7 + 1), lie = lieOf(o), W = o.wide, dark = o.side === 'dark', turn = r() < .5, much = o.near === 2 ? between(r, .8, .92) : between(r, .6, 1), from = r() * (1 - much), wave = r() * 6, piece = o.near === 2 ? (Math.floor(r() * 9) + r() * .12) / 9.1 : r(), /* (it keeps its red: see `pale` in leaf-material.ts) */ cutAt = (u: number): number => from + much * Math.min(1, Math.max(0, u + .016 * Math.sin(u * 11 + wave) * Math.sin(Math.PI * u))), shift = between(r, .86, 1.1), tone: RGB = [shift * between(r, .97, 1.03), shift, shift * between(r, .97, 1.03)];
  // rows lie closer where it is tied, at the wall and at the bar
  const rows: { at(u: number): V3; v: number; hang: number; side: boolean }[] = [], us = Array.from({ length: cols + 1 }, (_, i) => i / cols);
  for (let j = 0; j <= tops; j++) { const t = j / tops, v = 1 - (.55 * t + .45 * (.5 - .5 * Math.cos(Math.PI * t))); rows.push({ at: (u) => lie.top(u, v), v: (1 - v) * SEAM, hang: 0, side: false }); }
  for (let j = 1; j <= rounds; j++) rows.push({ at: (u) => lie.round(u, j / rounds), v: SEAM + .012 * j / rounds, hang: 0, side: false });
  if (dark) rows.push({ at: (u) => lie.round(u, 1), v: 0, hang: 0, side: true });
  for (let j = 1; j <= hangs; j++) { const s = j / hangs; rows.push({ at: (u) => lie.hang(u, s), v: dark ? 0 : SEAM + .012 + (1 - SEAM - .012) * s, hang: s, side: dark }); }
  const P = rows.map((q) => us.map((u) => q.at(u))), ids: number[][] = [], beat = r();
  // Where a person can land, loose folds sit above the battens until
  // a boot presses them flat. The ties stay pinned. The high quarter
  // of aWind.z stores up to .1 m of travel in the light canvas.
  const give = o.taut ? new Float32Array((cols + 1) * (tops + 1)) : null;
  if (give) {
    const [back, mid, front] = rafters(lie);
    for (let j = 1; j < tops; j++) {
      const row = P[j]!, d = rows[j]!.v / SEAM;
      const y = d < .5 ? back + 2 * d * (mid - back) : mid + (2 * d - 1) * (front - mid);
      for (let i = 1; i < cols; i++) {
        const [x, h, z] = row[i]!, free = freeCanvas(W, o.out, x, z);
        const rise = .88 * free * Math.max(0, y + .014 - h);
        row[i] = [x, h + rise, z];
        give[j * (cols + 1) + i] = free * Math.max(0, Math.min(.084, h + rise - y + .011));
      }
    }
  }
  rows.forEach((q, j) => { const seam = q.side && !q.hang, line = P[j]!, up = P[Math.max(0, seam ? j : j - 1)]!, down = P[Math.min(rows.length - 1, j + 1)]!;
    ids.push(line.map((at, i) => { const u = us[i]!, a = line[Math.max(0, i - 1)]!, b = line[Math.min(cols, i + 1)]!, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [down[i]![0] - up[i]![0], down[i]![1] - up[i]![1], down[i]![2] - up[i]![2]], n = [e[1]! * d[2]! - e[2]! * d[1]!, e[2]! * d[0]! - e[0]! * d[2]!, e[0]! * d[1]! - e[1]! * d[0]!], l = Math.hypot(...n) || 1;
      // hollows see less of the sky than ridges, and what hangs under the bar less than what lies on it
      const v = j <= tops ? 1 - q.v / SEAM : 0, high = j <= tops ? lie.crease(at[0], v) : 0, open = j <= tops ? Math.min(1, Math.max(.5, .86 + high * 7)) : .82 - .12 * Math.abs(Math.sin(u * W * 9)), cell = CELL[q.side ? 'side' : o.cloth], across = cutAt(turn ? 1 - u : u), y = q.side ? .62 + .38 * q.hang : q.v;
      const wear = 1 - .1 * Math.max(0, Math.sin(u * 7 + beat * 9)) * (1 - v), t: RGB = [tone[0] * wear, tone[1] * wear, tone[2] * wear];
      const cloth = give && j <= tops ? 1 - give[j * (cols + 1) + i]! / .4 : 1;
      return c.point(at, [n[0]! / l, n[1]! / l, n[2]! / l], cell[0] + (IN + across * (1 - 2 * IN)) * .5, 1 - (cell[1] + (IN + y * (1 - 2 * IN)) * .5), t, open, q.hang ? .1 + .5 * q.hang : j <= tops ? .16 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) : 0, beat + u * .35, cloth, piece); })); });
  for (let j = 0; j + 1 < rows.length; j++) { if (dark && rows[j + 1]!.side && !rows[j + 1]!.hang) continue; for (let i = 0; i < cols; i++) { const a = ids[j]![i]!, b = ids[j]![i + 1]!, e = ids[j + 1]![i]!, f = ids[j + 1]![i + 1]!; c.tri(a, e, f); c.tri(a, f, b); } }
}

/** What it hangs on, in the street's own shape: a pipe at the wall, the bar in front, rafters that bend under it, poles to the ground, eyelets and ties. */
export function awningFrame(s: Shape, o: Awning & { /** its upper edge over the ground */ high: number }): void {
  const r = dice(o.seed * 11 + 5), lie = lieOf(o), far = o.near === 0, W = o.wide, bays = Math.max(2, Math.round(W / 1.3)), sides = far ? 3 : o.near === 2 ? 8 : 5, WOOD = dyed([.15, .11, .075], { wet: .1, grime: .9 }), PIPE = p('metal-flaking', [1.5, 1.4, 1.3], { grime: .8 }), CORD = dyed([.36, .3, .2], { grime: .7 }), pipe = o.near === 2 || r() < .5;
  const line = (a: V3[], thick: number, paint = WOOD, n = sides): void => s.tube(a, thick, paint, n, true), front = (u: number, over = 0): V3 => { const b = lie.bar(Math.min(1, Math.max(0, u))); return [b[0] + over, b[1], b[2]]; };
  line([front(0, -between(r, .06, .2)), ...(far ? [0, .5, 1] : [0, .25, .5, .75, 1]).map((u) => front(u)), front(1, between(r, .06, .2))], BAR, pipe ? PIPE : WOOD); line([[-W / 2 - .08, -.05, .05], [W / 2 + .08, -.05, .05]], BAR);
  if (!far) line([[-W / 2 - .15, lie.bar(0)[1] - .09, o.out - .07], [W / 2 + .05, lie.bar(1)[1] - .075, o.out - .05]], .017);
  for (let i = 0; i <= bays; i++) { const end = !i || i === bays, u = end ? Math.abs((i ? 1 : 0) - .19 / W) : i / bays, n = far ? 3 : o.near === 1 ? 4 : 7; // (the outer ones stand in from the side, where the cloth turns down)
    line(Array.from({ length: n }, (_, j) => { const v = j / (n - 1); return [(u - .5) * W, lie.rest(u, v) - .022 - (j && j < n - 1 ? .085 : .02) - (j ? 0 : BAR), Math.max(.04, (1 - v) * o.out)] as V3; }), .019); }
  for (const u of W > 3.1 ? [0, .5, 1] : [0, 1]) { const b = front(u), x = b[0] * .985, away = between(r, -.05, .05); line([[x + away, -o.high, b[2] - .05 + between(r, -.04, .04)], [x, b[1] - .012, b[2] - .045], [x, b[1] + between(r, -.02, .015), b[2] - .045]], between(r, .026, .036)); if (!far) s.box([x + away - .11, -o.high, b[2] - .16], [x + away + .11, -o.high + .13, b[2] + .07], dyed([.3, .29, .27]), { bevel: .02, skip: 'y' });
    // rope round pole and bar
    if (!far) for (let k = 0, m = o.near === 2 ? 6 : 4; k < (m === 6 ? 3 : 1); k++) line(Array.from({ length: m + 1 }, (_, j) => { const g = j / m * 6.283; return [x + Math.cos(g) * .046, b[1] - (m === 6 ? .035 : .021) + k * .014, b[2] - .025 + Math.sin(g) * .058] as V3; }), m === 6 ? .007 : .015, CORD, m === 6 ? 4 : 3); } // (across the street the three turns are one)
  if (far) return;
  // a loop of cord through an eyelet at every tie: over the roll, round the bar
  for (const u of lie.ties) { const b = front(Math.min(.99, Math.max(.01, u))), q = BAR + .036; line(Array.from({ length: o.near === 2 ? 11 : 5 }, (_, j, a = o.near === 2 ? 10 : 4) => { const g = j / a * 6.283; return [b[0] + Math.sin(g * .5) * .012, b[1] + Math.cos(g) * q, b[2] + Math.sin(g) * q] as V3; }), .005, CORD, o.near === 2 ? 4 : 3); if (o.near === 2) { const e = lie.top(u, .05 / o.out); line(Array.from({ length: 9 }, (_, j) => { const g = j / 8 * 6.283; return [e[0] + Math.cos(g) * .013, e[1] + .004 + Math.sin(g) * .004, e[2] + Math.sin(g) * .013] as V3; }), .0035, p('plain', [.3, .24, .14], { wet: .5, metal: .7 }), 5); } }
}
/** The ground it shades, for whoever draws the light that comes through: four corners in the awning's own place, colour (linear), and how much of the sun comes through */
export function awningShade(o: Awning): { corners: readonly [V3, V3, V3, V3]; colour: RGB; through: number } { const l = lieOf(o), W = o.wide / 2, a = l.bar(0), b = l.bar(1), mean: Record<AwningCloth, RGB> = { red: [.5, .24, .19], teal: [.3, .34, .32], rose: [.52, .32, .28] }; return { corners: [[-W, 0, 0], a, b, [W, 0, 0]], colour: mean[o.cloth], through: .22 }; }
