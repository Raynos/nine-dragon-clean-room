// The grey kit: what a hand-written place (places/<district>/layout.ts) is built from. Every part is a box or a
// drum with a shade that says what it is; `soft` parts are only seen, `ghost` parts only felt. Axes as in the
// plan: x east, y up, z south. Nothing here chooses where anything goes.
import type { Anchor, Vec } from '../core/hook';
import { turn, type BoxCol, type Quat } from '../core/physics';
import { Rng } from '../core/rng';
import type { PlaceGeo, Solid, Updraft } from '../core/place';

export type P3 = readonly [x: number, y: number, z: number];
export type Span = readonly [from: number, to: number];
/** what a part is, so a painter and a player can tell it from its neighbour */
export type Shade =
  | 'floor' | 'wall' | 'mass' | 'slab' | 'trim' | 'room' | 'dark' | 'metal' | 'rail' | 'wood' | 'cloth' | 'red' | 'plant' | 'far' | 'folk'
  | 'warm' | 'cold' | 'glow' | 'lamp' | 'sign';
/** these give light */
export const LIT: ReadonlySet<Shade> = new Set<Shade>(['warm', 'cold', 'glow', 'lamp', 'sign']);
export interface Part extends BoxCol { shade: Shade; drum?: boolean; soft?: boolean; ghost?: boolean }
export interface How { soft?: boolean; ghost?: boolean; drum?: boolean; rot?: Quat }

const STOREY = 3.5;
const mul = (a: Quat, b: Quat): Quat => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});

/** A wall seen from the front: `u` along it (x or z), `v` up, `w` out of it towards us. */
export interface Face { along: 'x' | 'z'; at: number; out: 1 | -1 }

export class Build {
  readonly parts: Part[] = [];
  readonly anchors: Anchor[] = [];
  readonly updrafts: Updraft[] = [];
  private readonly rng = new Rng('grey');

  // ---------------------------------------------------------------- boxes
  box(shade: Shade, x: Span, y: Span, z: Span, how: How = {}): void {
    const s = (a: Span): [number, number] => [(a[0] + a[1]) / 2, Math.abs(a[1] - a[0]) / 2], [cx, hx] = s(x), [cy, hy] = s(y), [cz, hz] = s(z);
    if (hx * hy * hz > 0) this.parts.push({ shade, x: cx, y: cy, z: cz, hx, hy, hz, ...how });
  }
  /** a box on a wall's face */
  on(f: Face, shade: Shade, u: Span, v: Span, w: Span, how: How = {}): void {
    const d: Span = [f.at + f.out * w[0], f.at + f.out * w[1]];
    if (f.along === 'x') this.box(shade, u, v, d, how); else this.box(shade, d, v, u, how);
  }
  /** a straight piece from a to b, `w` wide and `h` thick: a beam, a pipe, a ramp, a rope */
  beam(shade: Shade, a: P3, b: P3, w: number, h = w, how: How = {}): void {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), yaw = Math.atan2(dx, dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const lie = mul(turn('y', yaw), turn('x', -pitch));
    const at = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2 };
    // (a drum stands along y)
    if (how.drum) this.parts.push({ shade, ...at, hx: w / 2, hy: l / 2, hz: h / 2, ...how, rot: mul(lie, turn('x', Math.PI / 2)) });
    else this.parts.push({ shade, ...at, hx: w / 2, hy: h / 2, hz: l / 2, ...how, rot: lie });
  }
  drum(shade: Shade, x: number, y: Span, z: number, r: number, how: How = {}): void { this.box(shade, [x - r, x + r], y, [z - r, z + r], { drum: true, ...how }); }
  /** a level floor with holes in it; its top is at `y` */
  plate(shade: Shade, x: Span, y: number, z: Span, thick: number, holes: readonly (readonly [Span, Span])[] = []): void {
    let rects: [Span, Span][] = [[x, z]];
    for (const [hx, hz] of holes) rects = rects.flatMap(([a, c]) => {
      const x0 = Math.max(a[0], hx[0]), x1 = Math.min(a[1], hx[1]), z0 = Math.max(c[0], hz[0]), z1 = Math.min(c[1], hz[1]);
      if (x0 >= x1 || z0 >= z1) return [[a, c]] as [Span, Span][];
      return ([[[a[0], x0], c], [[x1, a[1]], c], [[x0, x1], [c[0], z0]], [[x0, x1], [z1, c[1]]]] as [Span, Span][]).filter(([p, q]) => p[1] - p[0] > 1e-6 && q[1] - q[0] > 1e-6);
    });
    for (const [a, c] of rects) this.box(shade, a, [y - thick, y], c);
  }
  /** a sloped floor between two heights, along x or z */
  ramp(along: 'x' | 'z', from: number, to: number, y0: number, y1: number, side: Span, thick = 0.5, shade: Shade = 'floor'): void {
    const m = (side[0] + side[1]) / 2, w = side[1] - side[0], l = Math.hypot(to - from, y1 - y0), c = (thick / 2) * (Math.abs(to - from) / l);
    const p = (t: number, y: number): P3 => (along === 'x' ? [t, y - c, m] : [m, y - c, t]);
    this.beam(shade, p(from, y0), p(to, y1), w, thick);
  }
  /** Steps for the eye, a smooth slope for the feet. `to` may be higher or lower than `from`. */
  stair(along: 'x' | 'z', from: number, to: number, y0: number, y1: number, side: Span, o: { shade?: Shade; solid?: number; rails?: 'both' | 'low' | 'high' | 'none'; railShade?: Shade } = {}): void {
    const n = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.25)), run = (to - from) / n, up = y1 > y0, rise = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const a = from + run * i, b = a + run, top = up ? y0 + rise * (i + 1) : y0 + rise * i, foot = o.solid ?? top - 0.45;
      const u: Span = [Math.min(a, b), Math.max(a, b)];
      if (along === 'x') this.box(o.shade ?? 'floor', u, [foot, top], side, { soft: true }); else this.box(o.shade ?? 'floor', side, [foot, top], u, { soft: true });
    }
    // through the nosings at the top and level with the paving at the foot
    const m = (side[0] + side[1]) / 2, l = Math.hypot(to - from, y1 - y0), c = 0.2 * (Math.abs(to - from) / l), p = (t: number, y: number): P3 => (along === 'x' ? [t, y - c, m] : [m, y - c, t]);
    this.parts.push({ ...this.slope(p(from, y0), p(to, y1), side[1] - side[0], 0.4), shade: 'floor', ghost: true });
    const rails = o.rails ?? 'both', q = (t: number, y: number, s: number): P3 => (along === 'x' ? [t, y, s] : [s, y, t]);
    for (const s of rails === 'both' ? [side[0] + 0.06, side[1] - 0.06] : rails === 'low' ? [side[0] + 0.06] : rails === 'high' ? [side[1] - 0.06] : []) this.rail(q(from, y0, s), q(to, y1, s), { shade: o.railShade });
  }
  private slope(a: P3, b: P3, w: number, h: number): BoxCol {
    const n = this.parts.length;
    this.beam('floor', a, b, w, h);
    const { x, y, z, hx, hy, hz, rot } = this.parts.pop()!;
    if (this.parts.length !== n) throw new Error('a slope is one part');
    return { x, y, z, hx, hy, hz, rot };
  }
  /** Posts, a top rail and a low one; the body meets one thin wall. */
  rail(a: P3, b: P3, o: { high?: number; gap?: number; shade?: Shade; solid?: boolean } = {}): void {
    const h = o.high ?? 1.05, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / (o.gap ?? 1.6))), up = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]], s = o.shade ?? 'rail';
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; this.box(s, [x - 0.04, x + 0.04], [y, y + h], [z - 0.04, z + 0.04], { soft: true }); }
    this.beam(s, up(a, h), up(b, h), 0.09, 0.09, { soft: true });
    if (o.solid) this.beam(s, up(a, h / 2), up(b, h / 2), 0.05, h - 0.1, { soft: true });
    else for (const k of [0.36, 0.68]) this.beam(s, up(a, h * k), up(b, h * k), 0.04, 0.04, { soft: true });
    this.beam(s, up(a, h / 2), up(b, h / 2), 0.1, h, { ghost: true });
  }

  // ---------------------------------------------------------------- things
  /** washing on a line between two points */
  washing(a: P3, b: P3, n: number, seed = 1): void {
    const r = new Rng(`wash${seed}`), l = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l, flat = Math.abs(ux) > Math.abs(uz);
    this.beam('rail', a, b, 0.03, 0.03, { soft: true });
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, w = Math.min(l / n * 0.8, r.range(0.5, 1.5)), h = r.range(0.7, 1.6), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      this.box(r.chance(0.3) ? 'red' : 'cloth', flat ? [x - w / 2, x + w / 2] : [x - 0.03, x + 0.03], [y - h, y], flat ? [z - 0.03, z + 0.03] : [z - w / 2, z + w / 2], { soft: true });
    }
  }
  /** a cooling unit on its bracket */
  unit(f: Face, u: number, v: number): void { this.on(f, 'metal', [u - 0.45, u + 0.45], [v, v + 0.65], [0.08, 0.5]); this.on(f, 'trim', [u - 0.28, u + 0.28], [v + 0.1, v + 0.56], [0.5, 0.53], { soft: true, }); this.on(f, 'trim', [u - 0.5, u + 0.5], [v - 0.06, v], [0, 0.55], { soft: true }); }
  /** a sheet roof over something, dropping as it comes out */
  awning(f: Face, u: Span, v: number, out: number, shade: Shade = 'red', drop = 0.5): void {
    const m = (u[0] + u[1]) / 2, p = (w: number, y: number): P3 => (f.along === 'x' ? [m, y, f.at + f.out * w] : [f.at + f.out * w, y, m]);
    this.beam(shade, p(0, v), p(out, v - drop), u[1] - u[0], 0.07);
  }
  pot(x: number, y: number, z: number, s = 1): void { this.drum('trim', x, [y, y + 0.45 * s], z, 0.26 * s); this.box('plant', [x - 0.4 * s, x + 0.4 * s], [y + 0.45 * s, y + 1.25 * s], [z - 0.4 * s, z + 0.4 * s], { soft: true, rot: turn('y', 0.6) }); }
  crate(x: number, y: number, z: number, w = 0.7, h = 0.5, d = 0.5, shade: Shade = 'wood'): void { this.box(shade, [x - w / 2, x + w / 2], [y, y + h], [z - d / 2, z + d / 2]); }
  stool(x: number, y: number, z: number): void { this.drum('red', x, [y + 0.42, y + 0.5], z, 0.2, { soft: true }); this.box('trim', [x - 0.05, x + 0.05], [y, y + 0.42], [z - 0.05, z + 0.05], { soft: true }); }
  table(x: number, y: number, z: number, r = 0.5): void { this.drum('wood', x, [y + 0.7, y + 0.76], z, r); this.box('trim', [x - 0.06, x + 0.06], [y, y + 0.7], [z - 0.06, z + 0.06]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.stool(x + a * (r + 0.35), y, z + b * (r + 0.35)); }
  /** somebody standing, or sitting on something 0.5 high: grey, for the painter and for size */
  folk(x: number, y: number, z: number, sits = false): void {
    const d = sits ? 0.42 : 0;
    this.box('folk', [x - 0.19, x + 0.19], [y + (sits ? 0.42 : 0), y + 0.85 - d / 4], [z - 0.14, z + 0.14], { soft: true });
    this.box('folk', [x - 0.24, x + 0.24], [y + 0.85 - d / 2, y + 1.45 - d / 1.2], [z - 0.15, z + 0.15], { soft: true });
    this.drum('folk', x, [y + 1.48 - d / 1.2, y + 1.74 - d / 1.2], z, 0.12, { soft: true });
  }
  /** a bulb with a shade, hanging from `top` */
  bulb(x: number, y: number, z: number, top = y + 1): void { this.box('rail', [x - 0.015, x + 0.015], [y, top], [z - 0.015, z + 0.015], { soft: true }); this.drum('lamp', x, [y - 0.16, y + 0.06], z, 0.11, { soft: true }); this.drum('trim', x, [y + 0.06, y + 0.14], z, 0.24, { soft: true }); }
  tank(x: number, y: number, z: number, r: number, h: number): void { this.drum('metal', x, [y, y + h], z, r); this.drum('trim', x, [y + h, y + h + 0.12], z, r * 0.6, { soft: true }); for (const k of [0.25, 0.6]) this.drum('trim', x, [y + h * k, y + h * k + 0.07], z, r + 0.03, { soft: true }); }
  /** rungs up a wall: a hook climbs it, so it is only seen */
  ladder(f: Face, u: number, v: Span, w = 0.3): void { for (const s of [-0.28, 0.28]) this.on(f, 'rail', [u + s - 0.03, u + s + 0.03], v, [w - 0.03, w + 0.03], { soft: true }); for (let y = v[0] + 0.3; y < v[1]; y += 0.35) this.on(f, 'rail', [u - 0.28, u + 0.28], [y, y + 0.04], [w - 0.02, w + 0.02], { soft: true }); }
  /** a lit sign box: across the wall, or sticking out of it */
  sign(f: Face, u: Span, v: Span, w: Span, shade: Shade = 'sign'): void { this.on(f, 'trim', [u[0] - 0.08, u[1] + 0.08], [v[0] - 0.08, v[1] + 0.08], [w[0], w[1] - 0.05]); this.on(f, shade, u, v, [w[0] - (u[1] - u[0] < 0.6 ? 0.02 : 0), w[1]], { soft: true }); }
  /** a hold for the hook at a lip, and where it puts you down */
  hook(id: string, at: P3, land: P3): void { const v = (p: P3): Vec => ({ x: p[0], y: p[1], z: p[2] }); this.anchors.push({ id, ...v(at), land: v(land) }); }

  // ---------------------------------------------------------------- walls of homes
  /**
   * A wall of homes, drawn by hand as text: one string a storey, the top one first, one letter a bay.
   *   # blank   w lit window   d dark window   c cold white window   r red window   s shutter
   *   B balcony, lit door   b balcony, dark door   C cage, lit   k cage, dark   L lit window with washing out
   *   A blank with a cooler   a dark window with a cooler   T lit window under an awning   D door
   *   . left open: no wall at all
   * `back` metres of solid building stand behind it.
   */
  homes(f: Face, u: Span, y0: number, rows: readonly string[], o: { back?: number; h?: number; shade?: Shade; seed?: number } = {}): void {
    const h = o.h ?? STOREY, back = o.back ?? 3, deep = 0.7, wall = o.shade ?? 'wall', r = new Rng(`homes${o.seed ?? `${f.at}${u[0]}${y0}`}`);
    rows.forEach((row, k) => {
      const y = y0 + (rows.length - 1 - k) * h, n = row.length, bw = (u[1] - u[0]) / n, at = (i: number): number => u[0] + bw * i;
      const open = (c: string): readonly [number, number] | null => ('wdcrLTakCs'.includes(c) ? [0.95, 2.65] : 'BbD'.includes(c) ? [0, 2.45] : null);
      for (let i = 0; i < n;) {
        const c = row[i], hole = open(c);
        let j = i + 1;
        while (j < n && row[j] !== '.' && c !== '.' && String(open(row[j])) === String(hole)) j++;
        if (c !== '.') {
          const run: Span = [at(i), at(j)];
          if (back > deep) this.on(f, 'mass', run, [y, y + h], [-back, -deep]);
          if (!hole) this.on(f, wall, run, [y, y + h], [-deep, 0]);
          else {
            if (hole[0] > 0) this.on(f, wall, run, [y, y + hole[0]], [-deep, 0]);
            this.on(f, wall, run, [y + hole[1], y + h], [-deep, 0]);
            const pier = Math.max(0.35, bw * 0.2);
            for (let m = i; m <= j; m++) this.on(f, wall, [Math.max(run[0], at(m) - pier), Math.min(run[1], at(m) + pier)], [y + hole[0], y + hole[1]], [-deep, 0]);
            for (let m = i; m < j; m++) this.bay(f, row[m], [at(m) + pier, at(m + 1) - pier], y, hole, r);
          }
          for (let m = i; m < j; m++) if (row[m] === 'A') this.unit(f, (at(m) + at(m + 1)) / 2 + r.range(-0.4, 0.4), y + r.range(0.6, 1.9));
        }
        i = j;
      }
    });
  }
  private bay(f: Face, c: string, u: Span, y: number, hole: readonly [number, number], r: Rng): void {
    const m = (u[0] + u[1]) / 2, w = u[1] - u[0], v: Span = [y + hole[0], y + hole[1]];
    const lit: Shade = 'wBCLT'.includes(c) ? 'warm' : c === 'c' ? 'cold' : c === 'r' ? 'glow' : c === 's' ? 'metal' : c === 'D' ? 'wood' : 'dark';
    this.on(f, lit, u, v, [-0.7, c === 's' || c === 'D' ? -0.15 : -0.42]);
    // the bars of the window, dark against the light
    if (c !== 's' && c !== 'D') { for (let k = 1; k < Math.max(2, Math.round(w / 0.7)); k++) { const x = u[0] + (w * k) / Math.max(2, Math.round(w / 0.7)); this.on(f, 'trim', [x - 0.03, x + 0.03], v, [-0.42, -0.34], { soft: true }); } this.on(f, 'trim', u, [y + 1.95, y + 2.02], [-0.42, -0.34], { soft: true }); }
    if (c === 'a') this.unit(f, m, y + 0.15);
    if (c === 'T') this.awning(f, [u[0] - 0.25, u[1] + 0.25], y + 3, 0.95, r.chance(0.5) ? 'red' : 'metal', 0.35);
    if (c === 'L') { const a = y + 1.1, o = 0.9, p = (x: number): P3 => (f.along === 'x' ? [x, a, f.at + f.out * o] : [f.at + f.out * o, a, x]); for (const x of [u[0], u[1]]) this.on(f, 'rail', [x - 0.02, x + 0.02], [a - 0.02, a + 0.02], [0, o], { soft: true }); this.washing(p(u[0] - 0.2), p(u[1] + 0.2), 3, Math.round(m * 7 + y)); }
    if (c === 'C' || c === 'k') {
      const o = 0.85, a: Span = [u[0] - 0.2, u[1] + 0.2], b: Span = [y + 0.75, y + 2.85];
      this.on(f, 'slab', a, [b[0] - 0.1, b[0]], [0, o]);
      this.on(f, 'metal', [a[0] - 0.1, a[1] + 0.1], [b[1], b[1] + 0.07], [0, o + 0.2]);
      for (const k of [0, 0.25, 0.5, 0.75, 1]) { const x = a[0] + (a[1] - a[0]) * k; this.on(f, 'rail', [x - 0.02, x + 0.02], b, [o - 0.04, o], { soft: true }); }
      for (const k of [0.33, 0.66]) this.on(f, 'rail', a, [b[0] + 2.1 * k, b[0] + 2.1 * k + 0.04], [o - 0.04, o], { soft: true });
      this.on(f, 'rail', a, b, [0, o], { ghost: true });
      if (r.chance(0.5)) this.on(f, 'plant', [m - 0.4, m + 0.3], [b[0], b[0] + 0.5], [o - 0.4, o - 0.06], { soft: true });
    }
    if (c === 'B' || c === 'b') this.balcony(f, [u[0] - 0.45, u[1] + 0.45], y, 1.35, r.chance(0.5));
  }
  /** a balcony with rails; you can stand on it */
  balcony(f: Face, u: Span, y: number, out: number, washing = false): void {
    this.on(f, 'slab', u, [y - 0.22, y], [0, out]);
    const p = (x: number, w: number): P3 => (f.along === 'x' ? [x, y, f.at + f.out * w] : [f.at + f.out * w, y, x]);
    this.rail(p(u[0] + 0.05, out - 0.06), p(u[1] - 0.05, out - 0.06), { gap: 0.9 });
    for (const x of [u[0] + 0.05, u[1] - 0.05]) this.rail(p(x, 0), p(x, out - 0.06), { gap: 1.5 });
    if (washing) { const a = p(u[0], out), b = p(u[1], out); this.washing([a[0], y + 2.2, a[2]], [b[0], y + 2.2, b[2]], 4, Math.round(u[0] * 3 + y)); }
  }
  /** beams across under a ceiling whose belly is at `y` */
  beams(along: 'x' | 'z', run: Span, across: Span, y: number, every: number, deep = 0.8, wide = 0.6): void {
    for (let t = run[0] + every / 2; t < run[1]; t += every) if (along === 'x') this.box('slab', [t - wide / 2, t + wide / 2], [y - deep, y], across); else this.box('slab', across, [y - deep, y], [t - wide / 2, t + wide / 2]);
  }

  /** what the hero meets */
  geo(spawn: Vec): PlaceGeo {
    const solids: Solid[] = this.parts.filter((p) => !p.soft).map(({ x, y, z, hx, hy, hz, rot }) => ({ x, y, z, hx, hy, hz, rot, tone: 'wall' }));
    return { solids, anchors: this.anchors, updrafts: this.updrafts, labels: [], spawn };
  }
  get chance(): Rng { return this.rng; }
}
