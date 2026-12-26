// The forms of the things that hang and stand all over the city: awnings, tarpaulins, street stalls, tents, roofs of tin. Each in three: 0 one stands before it, 1 from 14 m, 2 from 45 m.
// They keep to the outline of the plain box they stand for (that is what one bumps into). A form is drawn once and stretched a little to fit, so each kind has a few lengths.
//
// Origin and axes are the box's own: x along it, y up. What hangs on a wall has the wall at +z and the street at -z, as the city's file has it. `cloth` takes the thing's own dye, `tin` as well;
// `frame` (poles, tables, goods) keeps its colours. No page is needed: only numbers are made here.
import { Shape, type Paint, type V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { between, dyed, p } from '../look/things/make';
import { Cloth } from './cloth';

export type Level = 0 | 1 | 2;
export interface Form { cloth?: Cloth; /** what a stall sells, in its trade's colour, or the sheet tied over it */ goods?: Cloth; frame?: Shape; tin?: Shape }
export const WOOD = dyed([.15, .11, .075], { grime: .9 }), PIPE = p('metal-flaking', [1.5, 1.4, 1.3], { grime: .8 }), ROPE = dyed([.36, .3, .2], { grime: .7 }), PLANK = p('wood-planks', [1.3, 1.15, 1], { grime: .7 });
export const bar = (s: Shape, a: V3, b: V3, r: number, paint: Paint, sides: number): void => s.tube([a, b], r, paint, sides, sides > 4);
export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A cloth from the wall over a bar, its edge hanging down in lobes. `l` m long, `w` m from the wall */
export function awning(l: number, w: number, seed: number, level: Level, o: { fringe: number; drop: number; ropes?: boolean; /** its bars go into this one */ frame?: Shape }): Form {
  const r = dice(seed * 19 + 3), cloth = new Cloth(), frame = o.frame ?? new Shape(), bays = Math.max(2, Math.round(l / 1.1)), sag = between(r, .05, .1) * w, lean = between(r, -.05, .05), way = r() * 6, striped = r() < .4, stripes = Math.max(5, Math.round(l / .3)) | 1, folds = Array.from({ length: 7 }, () => [between(r, -.5, .5) * l, between(r, .05, .12), between(r, -.35, .35), between(r, .018, .045)] as const);
  const pull = (x: number, v: number): number => { let y = 0; for (const [at, wide, drift, deep] of folds) { const q = (x - at - drift * v) / (wide + .05 * v); y += deep * (1 - q * q) * Math.exp(-.5 * q * q) * smooth(1, .45, v) * smooth(0, .1, v); } return y; };
  // v from the wall (0) to the bar (1)
  const top = (u: number, v: number): V3 => { const x = (u - .5) * l; return [x, o.drop * (.55 - v) + lean * (u - .5) * v - 4 * v * (1 - v) * sag * (.35 + .65 * Math.sin(Math.PI * bays * u) ** 2) - v * .025 * Math.sin(Math.PI * bays * u) ** 2 + (level < 2 ? pull(x, v) : 0), w / 2 - v * w]; };
  const pale = (u: number): number => (striped && level < 2 && Math.floor(u * stripes) % 2 ? 1 : 0), cols = level === 0 ? Math.max(16, Math.round(l * 9)) : level === 1 ? bays * 4 : 2, rows = level === 0 ? 8 : level === 1 ? 4 : 1;
  cloth.sheet(cols, rows, (u, v) => ({ at: top(u, v), u: u * l, v: v * w, shade: .84 + .16 * Math.sin(Math.PI * bays * u) ** 2 * v, wet: smooth(.55, 1, v) * .7 + smooth(.5, 1, Math.sin(Math.PI * bays * u) ** 2 * 4 * v * (1 - v)) * .4, pale: pale(u), loose: 4 * v * (1 - v) * Math.sin(Math.PI * u) * .5 }));
  const lobes = Math.max(3, Math.round(l * (striped ? stripes / l : 2.6))), hang = (u: number, s: number): V3 => { const e = top(u, 1), k = Math.abs(Math.sin(Math.PI * lobes * u)); return [e[0], e[1] - o.fringe * s * (level === 2 ? .9 : .72 + .36 * k ** .7 + .06 * Math.sin(u * 23 + way)), e[2] - .012 + (level === 2 ? 0 : .025 * Math.sin(u * lobes * 6.283 + way) * s)]; };
  cloth.sheet(level === 0 ? lobes * 4 : level === 1 ? lobes * 2 : 1, level === 0 ? 3 : 1, (u, s) => ({ at: hang(u, s), u: u * l, v: w + s * o.fringe, shade: .8 + .1 * (1 - s), wet: .35 + .65 * s, pale: pale(u), loose: s }));
  if (level === 2) return { cloth };
  const n = level ? 3 : 6, e0 = top(0, 1), e1 = top(1, 1), half = l / 2; bar(frame, [e0[0] - .06, e0[1] - .02, e0[2] + .01], [e1[0] + .06, e1[1] - .02, e1[2] + .01], .018, PIPE, n); bar(frame, [-half - .04, o.drop * .55 - .02, w / 2 - .02], [half + .04, o.drop * .55 - .02, w / 2 - .02], .02, WOOD, n);
  for (let i = 0; i <= (l > 2.4 ? 2 : 1); i++) {
    const u = l > 2.4 ? [.04, .5, .96][i]! : [.05, .95][i]!, x = (u - .5) * l, e = top(u, 1); bar(frame, [x, o.drop * .55 - .03, w / 2 - .01], [x, e[1] - .03, e[2] + .02], .012, PIPE, n);
    if (o.ropes) bar(frame, [x, o.drop * .55 + .95, w / 2], [x, e[1], e[2]], level ? .009 : .006, ROPE, level ? 3 : 4); else bar(frame, [x, o.drop * .55 - .55, w / 2 - .01], [x, e[1] - .03, e[2] + w * .22], .013, PIPE, n);
  }
  if (!level) for (let i = 0; i < bays * 2 + 1; i++) { const e = top(i / (bays * 2), 1); frame.tube(Array.from({ length: 6 }, (_, k) => { const a = k / 5 * 6.283; return [e[0] + k * .003, e[1] - .012 + Math.cos(a) * .034, e[2] + .008 + Math.sin(a) * .034] as V3; }), .005, ROPE, 3); }
  return { cloth, frame };
}

/** A tarpaulin between two bars, its edges hanging down on both long sides: the same to either side, for where the wall may stand on this one or that. Cords every hand's breadth, a hollow where rain stands */
export function tarp(l: number, w: number, seed: number, level: Level, fringe: number): Form {
  const r = dice(seed * 29 + 11), cloth = new Cloth(), frame = new Shape(), bays = Math.max(2, Math.round(l / 1.3)), sag = between(r, .09, .16), way = r() * 6, n = level ? 3 : 6, lean = between(r, -.06, .06), at = (u: number, v: number): V3 => { const k = 4 * v * (1 - v); return [(u - .5) * l, lean * (v - .5) - sag * k * (.45 + .55 * Math.sin(Math.PI * u)) - (level < 2 ? .02 * Math.sin(Math.PI * bays * u) ** 2 * (1 - k) + .012 * Math.sin(u * 19 + v * 7 + way) * k : 0), (v - .5) * w]; };
  cloth.sheet(level === 0 ? Math.max(12, Math.round(l * 6)) : level === 1 ? bays * 3 : 2, level === 0 ? 8 : level === 1 ? 4 : 2, (u, v) => { const k = 4 * v * (1 - v) * Math.sin(Math.PI * u); return { at: at(u, v), u: u * l, v: v * w, shade: .86 + .14 * (1 - k), wet: smooth(.55, 1, k) * .9, loose: k * .4 }; });
  for (const v of [0, 1]) cloth.sheet(level === 0 ? Math.max(12, Math.round(l * 7)) : level === 1 ? bays * 3 : 1, level === 0 ? 2 : 1, (a, s) => { const u = v ? a : 1 - a, e = at(u, v), k = Math.abs(Math.sin(u * l * 3.1 + way + v)); return { at: [e[0], e[1] - fringe * s * (level === 2 ? .9 : .7 + .5 * k), e[2] + (level === 2 ? 0 : .02 * Math.sin(u * l * 9 + way) * s)], u: u * l, v: w + s * fringe, shade: .82, wet: .4 + .6 * s, loose: s }; });
  if (level === 2) return { cloth };
  for (const v of [0, 1]) { const a = at(0, v), b = at(1, v); bar(frame, [a[0] - .08, a[1] - .02, a[2]], [b[0] + .08, b[1] - .02, b[2]], .019, v ? PIPE : WOOD, n); } for (const u of [.03, .97]) { const a = at(u, 0), b = at(u, 1); bar(frame, [a[0], a[1] - .045, a[2] - .05], [b[0], b[1] - .045, b[2] + .05], .016, WOOD, n); }
  if (!level) for (const v of [0, 1]) for (let i = 0; i <= bays * 3; i++) { const e = at(i / (bays * 3), v); frame.tube(Array.from({ length: 6 }, (_, k) => { const q = k / 5 * 6.283; return [e[0] + k * .003, e[1] - .014 + Math.cos(q) * .036, e[2] + Math.sin(q) * .036] as V3; }), .005, ROPE, 3); }
  return { cloth, frame };
}

/** Sheets of ribbed tin on battens, `l` along, `w` the way the water runs. They overlap, their ends are uneven, and one is newer or rustier than the others */
export function tin(l: number, h: number, w: number, seed: number, level: Level): Form {
  const s = new Shape(), /* (from farther off its battens wear its own paint: one draw less) */ frame = level ? s : new Shape(), r = dice(seed * 13 + 1), y = h / 2 - .03;
  if (level === 2) { s.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], p('metal-sheet', [1, 1, 1], { grime: .9, turn: false }), {}); return { tin: s }; }
  const count = Math.max(2, Math.round(l / .85)), pitch = level ? .18 : .09, ribs = level ? .012 : .016;
  for (let k = 0; k < count; k++) {
    const x0 = -l / 2 + l * k / count - (k ? .05 : 0), x1 = -l / 2 + l * (k + 1) / count, lift = (k % 2) * .014, a0 = -w / 2 + between(r, -.03, .07), a1 = w / 2 + between(r, -.07, .03), skew = between(r, -.02, .02), tone = between(r, .72, 1.2), rust = r() < .3, paint = p(rust ? 'metal-flaking' : 'metal-sheet', rust ? [2 * tone, 1.7 * tone, 1.5 * tone] : [tone, tone, tone], { grime: .9, wet: .3 });
    const n = Math.max(2, Math.round((x1 - x0) / pitch) * 2), rows = level ? 1 : 2;
    for (const side of [1, -1]) { const under = side < 0 ? p('metal-flaking', [1.3 * tone, 1.2 * tone, 1.1 * tone], { grime: 1 }) : paint, ids: number[] = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = a0 + (a1 - a0) * j / rows + skew * (i / n - .5), wave = i % 2 ? 1 : -1; ids.push(s.point([x, y + lift + wave * ribs - (side < 0 ? .003 : 0) - (j === 1 && rows === 2 ? .012 : 0), z], [0, side, 0], x, z, under)); }
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = ids[j * (n + 1) + i]!, b = a + 1, c = a + n + 1, d = c + 1; if (side > 0) { s.tri(a, c, d); s.tri(a, d, b); } else { s.tri(a, d, c); s.tri(a, b, d); } } }
  }
  const beams = Math.max(2, Math.round(w / 1.1)); for (let i = 0; i < beams; i++) { const z = -w / 2 + .12 + (w - .24) * i / (beams - 1), b: Paint = i % 2 ? WOOD : PLANK; frame.box([-l / 2 + .02, -h / 2, z - .03], [l / 2 - .02, y - .02, z + .03], b, { skip: 'Y' }); }
  if (!level) { for (let i = 0; i < 3; i++) if (r() < .65) { const x = between(r, -.42, .42) * l, z = between(r, -.38, .38) * w; frame.at([x, y + .03, z], r() * 90, () => frame.box([-.1, 0, -.05], [.1, .07, .05], p('paving-blocks', [1.6, 1, .8]), { bevel: .008 })); } if (r() < .5) { const x = between(r, -.3, .3) * l; frame.tube([[x, y + .03, -w / 2 + .1], [x + .2, y + .035, 0], [x + .05, y + .03, w / 2 - .1]], .012, dyed([.03, .03, .035]), 4); } }
  return level ? { tin: s } : { tin: s, frame };
}
