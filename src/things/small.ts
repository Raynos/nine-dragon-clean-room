// What hangs and stands about by the thousand: washing, pennants, loose cloths, air boxes, drums and tanks. Forms as in forms.ts, but fitted to a box in its height too: each is drawn `h` m high.
import { Shape, type V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { between, p } from '../look/things/make';
import { Cloth, type Dot } from './cloth';
import { bar, PLANK, smooth, type Form, type Level } from './forms';

type V2 = readonly [number, number];
/** A garment on its rod, or a towel laid over it. By `seed`: a shirt, trousers, a towel, a vest */
export function washing(l: number, h: number, seed: number, level: Level): Form {
  const cloth = new Cloth(); cloth.lit = { clean: 0.9 }; const r = dice(seed * 19 + 3), way = r() * 6, what = seed % 4, top = h / 2, n = [6, 2, 1][level]!, m = [8, 3, 1][level]!, rough = level < 2 ? 1 : 0;
  /** a piece between four corners, x and m below the rod: across from a to b at its top, from c to d at its foot. `wide`: how wide it is on its way down, beside that; `out`: which way it bellies */
  const piece = (a: V2, b: V2, c: V2, d: V2, out: number, o: { stripes?: boolean; wide?: (v: number) => number } = {}): void => cloth.sheet(n, m, (u, v) => {
    const k = o.wide?.(v) ?? 1, x = ((a[0] + (c[0] - a[0]) * v) * (1 - u) + (b[0] + (d[0] - b[0]) * v) * u) * k, y = (a[1] + (c[1] - a[1]) * v) * (1 - u) + (b[1] + (d[1] - b[1]) * v) * u, down = y / h, fold = Math.sin(x * 26 + down * 2.2 + way);
    const dot: Dot = { at: [x + rough * 0.012 * Math.sin(down * 7 + way) * down, top - y - rough * 0.02 * Math.sin(x * 14 + way) * down, out * (0.005 + 0.032 * Math.sin(Math.PI * u) * smooth(0, 0.3, down)) + rough * 0.016 * fold * down], u: x, v: y, shade: 0.76 + 0.24 * (0.5 + 0.5 * fold), wet: smooth(0.75, 1, down) * 0.6, loose: down * 0.7, pale: o.stripes && (down * 7) % 1 < 0.35 ? 1 : 0 }; return dot;
  });
  const both = level === 0 ? [1, -1] : [1], w = l / 2;
  // a shirt: its sleeves begin inside its shoulders and hang outward
  if (what === 0) for (const z of both) { piece([-w * 0.6, 0.01], [w * 0.6, 0.01], [-w * 0.66, h * 0.92], [w * 0.66, h * 0.92], z); for (const s of [-1, 1]) { const near = [w * 0.5 * s, 0.012] as V2, below = [w * 0.5 * s, h * 0.24] as V2, cuff = [w * 1.16 * s, h * 0.4] as V2, under = [w * 0.86 * s, h * 0.5] as V2; if (s > 0) piece(below, near, under, cuff, z); else piece(near, below, cuff, under, z); } }
  // trousers: two legs that lie over each other at the waist
  if (what === 1) for (const z of both) for (const s of [-1, 1]) { const outer = w * 0.72 * s, inner = -w * 0.06 * s, foot = [w * 0.8 * s, w * 0.24 * s] as const; if (s > 0) piece([inner, 0], [outer, 0], [foot[1], h], [foot[0], h], z); else piece([outer, 0], [inner, 0], [foot[0], h], [foot[1], h], z); }
  // a towel laid over the rod, longer on one side
  if (what === 2) { piece([-w, 0], [w, 0], [-w * 0.98, h], [w * 0.98, h], 1, { stripes: true }); if (level < 2) piece([w, 0], [-w, 0], [w * 0.98, h * 0.62], [-w * 0.98, h * 0.62], -1, { stripes: true }); }
  // a vest, narrow at its shoulders
  if (what === 3) for (const z of both) piece([-w * 0.72, 0.01], [w * 0.72, 0.01], [-w * 0.76, h * 0.88], [w * 0.76, h * 0.88], z, { wide: (v) => 0.66 + 0.34 * smooth(0.08, 0.36, v) });
  return { cloth };
}

/** A long flag from a line, its foot cut to a point, in two tails or straight */
export function flag(l: number, h: number, seed: number, level: Level): Form {
  const cloth = new Cloth(); cloth.lit = { clean: 0.5 }; const way = seed * 2.3, cut = seed % 3, rough = level < 2 ? 1 : 0, foot = (u: number): number => (cut === 0 ? 0.78 + 0.22 * (1 - Math.abs(2 * u - 1)) : cut === 1 ? 0.8 + 0.2 * Math.abs(2 * u - 1) : 0.97);
  cloth.sheet([6, 2, 1][level]!, [8, 3, 1][level]!, (u, v) => { const y = v * (level === 2 ? 0.92 : foot(u)), fold = Math.sin(v * 5 + u * 3 + way); return { at: [(u - 0.5) * l * (1 - 0.06 * v), h / 2 - y * h, rough * 0.035 * fold * v], u: u * l, v: y * h, shade: 0.82 + 0.18 * (0.5 + 0.5 * fold), wet: smooth(0.7, 1, v) * 0.5, loose: v, pale: level === 2 ? .16 : Math.abs(u - 0.5) > 0.4 || y > 0.9 ? 1 : 0 }; });
  return { cloth };
}

/** Broad linen on the ward tower. Pinned at two corners. The weight below each
 * peg gathers the warp and leaves the centre of the line with some slack. */
export function linen(l: number, h: number, seed: number, level: Level): Form {
  const cloth = new Cloth();
  const turn = seed * 1.72, handed = seed % 2 ? -1 : 1;
  const rows = [24, 8, 3][level]!, cols = [18, 8, 4][level]!;
  cloth.sheet(cols, rows, (u, v) => {
    const a = u - .5, loose = v * (.73 + .27*v), slack = 1 - 4*a*a;
    const billow = Math.sin(v*3.7 + u + turn) * slack;
    const pleat = Math.sin(u*10 + turn + Math.sin(3*v + u)*.85);
    const ripple = Math.sin(u*32 - 5*v + turn);
    const fold = pleat * .78 + ripple * .22;
    const x = l*a*(.95 - .055*v) + v*(.038*pleat + handed*.05*v);
    const y = h*(.5 - .947*v) - slack*.052 - v*(.026*fold + handed*a*.065);
    const z = (fold * (.069 + .053*v) + billow*.12) * (1 - (1-slack)*(1-v));
    const edging = Math.abs(a) > .478 || v === 1;
    const band = level === 0 && Math.abs(v - .917) < .01;
    cloth.lit = { clean: .76, hue: band ? [.19, .36, .4] : edging ? [.72, .735, .69] : [.91, .96, .96] };
    return {
      at: [x, y, z], u: u*l, v: v*h,
      shade: .565 + .126*fold - .096*v + .05*billow, wet: .11 + v*v*.46, loose,
    };
  });
  return { cloth };
}

/** The outer half of an air conditioner: a grille with its fan on both broad sides (which of them the wall is on, the city's file does not say) */
export function airBox(l: number, h: number, w: number, seed: number, level: Level): Form {
  const s = new Shape(), body = p('metal-sheet', [1, 1, 0.95], { grime: 0.75 }), dark = p('metal-flaking', [0.22, 0.22, 0.23], { grime: 0.9 }), a: V3 = [-l / 2, -h / 2, -w / 2], b: V3 = [l / 2, h / 2, w / 2]; if (level === 2) { s.box(a, b, body); return { tin: s }; }
  s.box(a, b, body, level === 0 ? { bevel: 0.018 } : {}); const r = Math.min(h * 0.42, l * 0.3), n = level === 0 ? 14 : 8, cx = -l * 0.12;
  for (const z of [-1, 1]) {
    const at = z * (w / 2 + 0.007), dot = (x: number, y: number, out: number, paint = dark): number => s.point([cx + x, y, at + z * out], [0, 0, z], x, y, paint), mid = dot(0, 0, 0), ring = Array.from({ length: n }, (_, i) => dot(Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r, 0));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (z > 0) s.tri(mid, ring[i]!, ring[j]!); else s.tri(mid, ring[j]!, ring[i]!); }
    if (level) continue; const bright = p('metal-sheet', [1.1, 1.1, 1.05], { grime: 0.6 });
    // the guard: rings of wire, and the slats beside the fan
    for (const k of [1, 0.66, 0.33]) s.tube(Array.from({ length: n + 1 }, (_, i): V3 => [cx + Math.cos(i / n * 6.283) * r * k, Math.sin(i / n * 6.283) * r * k, at + z * 0.012]), 0.004, bright, 3, false);
    for (let i = 0; i < 4; i++) { const q = i / 4 * 3.1416; s.tube([[cx - Math.cos(q) * r, -Math.sin(q) * r, at + z * 0.012], [cx + Math.cos(q) * r, Math.sin(q) * r, at + z * 0.012]], 0.004, bright, 3, false); }
    for (let i = 0; i < 5; i++) { const y = -h * 0.3 + i * h * 0.15, x = cx + r + 0.03; if (l / 2 - 0.03 - x > 0.05) s.box([x, y, Math.min(at, at + z * 0.008)], [l / 2 - 0.03, y + 0.025, Math.max(at, at + z * 0.008)], dark); }
  }
  if (level === 0) for (const y of [-1, 1]) s.tube([[l / 2, y * h * 0.1 - h * 0.2, 0], [l / 2 + 0.05, y * h * 0.1 - h * 0.2, 0], [l / 2 + 0.06, y * h * 0.1 - h * 0.2 - 0.1, 0]], 0.012, dark, 5, false);
  return { tin: s };
}

/** A drum or a tank, along its own x like every bar of the city: hoops round it, its lid a little inside its rim */
export function drum(l: number, h: number, w: number, seed: number, level: Level, hoops: number): Form {
  const s = new Shape(), r = dice(seed * 31 + 7), n = [16, 9, 6][level]!, tone = between(r, 0.85, 1.15), side = p('metal-sheet', [tone, tone, tone], { grime: 0.95 }), lid = p('metal-flaking', [0.9, 0.85, 0.8], { grime: 0.9 }), rows: [number, number][] = level === 2 ? [[-0.5, 1], [0.5, 1]] : [[-0.5, 0.985], [-0.5 + 0.02, 1]];
  if (level < 2) { for (let i = 0; i < hoops; i++) { const x = -0.5 + (i + 1) / (hoops + 1); if (level === 0) rows.push([x - 0.022, 0.97], [x, 1], [x + 0.022, 0.97]); else rows.push([x, 1]); } rows.push([0.48, 1], [0.5, 0.985]); }
  const dot = ([x, k]: [number, number], i: number): number => { const a = i / n * 6.283, c = Math.cos(a), q = Math.sin(a); return s.point([x * l, c * h / 2 * k, q * w / 2 * k], [0, c, q], i / n * 3.14 * h, x * l, side); };
  const all = rows.map((row) => Array.from({ length: n + 1 }, (_, i) => dot(row, i))); for (let j = 0; j + 1 < all.length; j++) for (let i = 0; i < n; i++) { const a = all[j]![i]!, b = all[j]![i + 1]!, c = all[j + 1]![i]!, d = all[j + 1]![i + 1]!; s.tri(a, b, d); s.tri(a, d, c); }
  for (const e of [-1, 1]) { const x = e * l * (level === 0 ? 0.485 : 0.5), mid = s.point([x, 0, 0], [e, 0, 0], 0, 0, lid), ring = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return s.point([x, Math.cos(a) * h / 2 * 0.985, Math.sin(a) * w / 2 * 0.985], [e, 0, 0], Math.cos(a) * h / 2, Math.sin(a) * w / 2, lid); }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (e > 0) s.tri(mid, ring[i]!, ring[j]!); else s.tri(mid, ring[j]!, ring[i]!); } }
  if (level === 0) bar(s, [l * 0.485, h * 0.24, w * 0.1], [l * 0.485 + 0.02, h * 0.24, w * 0.1], Math.min(0.03, h * 0.08), lid, 8);
  return { tin: s };
}

/** Three crates of plastic one on the other, none quite over the one below: slats with gaps between them, and a board on the top one, on which a cat may lie */
export function crates(l: number, h: number, w: number, seed: number, level: Level): Form {
  const s = new Shape(), r = dice(seed * 37 + 11), n = 3, high = h / n; if (level === 2) { s.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], p('metal-sheet', [1, 1, 1], { grime: 0.8 })); return { tin: s }; }
  for (let i = 0; i < n; i++) {
    const tone = between(r, 0.75, 1.2), paint = p('metal-sheet', [tone, tone, tone], { grime: 0.8 }), dx = between(r, -0.02, 0.02), a = l / 2 - 0.02, b = w / 2 - 0.012, y = -h / 2 + i * high;
    s.box([dx - a, y, -b], [dx + a, y + 0.02, b], paint); const slats = level ? 1 : 3, each = (high - 0.035) / slats;
    for (let k = 0; k < slats; k++) { const y0 = y + 0.02 + k * each, y1 = y0 + each * (level ? 1 : 0.68); for (const e of [-1, 1]) { s.box([dx - a, y0, e * b - 0.008], [dx + a, y1, e * b + 0.008], paint); s.box([dx + e * a - 0.008, y0, -b], [dx + e * a + 0.008, y1, b], paint); } }
    if (!level) for (const e of [-1, 1]) for (const q of [-1, 1]) s.box([dx + e * a - 0.016, y, q * b - 0.016], [dx + e * a + 0.016, y + high - 0.01, q * b + 0.016], paint);
  }
  s.box([-l / 2 + 0.01, h / 2 - 0.018, -w / 2 + 0.02], [l / 2 - 0.02, h / 2, w / 2 - 0.01], PLANK);
  return { tin: s };
}
/** a line or a rod, along its own x */
export const line = (l: number, h: number, w: number, level: Level): Form => { const s = new Shape(); s.tube([[-l / 2, 0, 0], [l / 2, 0, 0]], Math.max(h, w) / 2, p('metal-flaking', [0.7, 0.7, 0.7], { grime: 0.8 }), level ? 3 : 6, false); return { tin: s }; };
