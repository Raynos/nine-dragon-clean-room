// The grey kit: what a hand-written place (places/<district>/layout.ts) is built from. Every part is a box or a
// drum with a shade that says what it is; `soft` parts are only seen, `ghost` parts only felt. Axes as in the
// plan: x east, y up, z south. Nothing here chooses where anything goes.
import type { CanvasRoof } from '../core/canvas-roof';
import type { Anchor, Vec } from '../core/hook';
import { turn, type BoxCol, type Quat } from '../core/physics';
import { Rng } from '../core/rng';
import type { PlaceGeo, Solid, Updraft } from '../core/place';

export type P3 = readonly [x: number, y: number, z: number];
export type Span = readonly [from: number, to: number];
/** what a part is, so a painter and a player can tell it from its neighbour */
export type Shade =
  | 'floor' | 'wall' | 'mass' | 'slab' | 'trim' | 'room' | 'dark' | 'metal' | 'rail' | 'wood' | 'cloth' | 'red' | 'plant' | 'far' | 'folk'
  | 'bars' | 'mint' | 'blush' | 'pale' | 'ochre'
  | 'warm' | 'dim' | 'cold' | 'jade' | 'rose' | 'glow' | 'gold' | 'lamp' | 'tube' | 'ember' | 'sign';
/** these give light */
export const LIT: ReadonlySet<Shade> = new Set<Shade>(['warm', 'dim', 'cold', 'jade', 'rose', 'glow', 'gold', 'lamp', 'tube', 'ember', 'sign']);
const SEEN_PAST: ReadonlySet<Shade> = new Set<Shade>(['bars', 'rail', 'folk']);
/** `home`: which call of homes() made it (Build.walls); `mark`: which set piece it stands in for (Build.marks) */
export interface Part extends BoxCol { canopy?: CanvasRoof; shade: Shade; drum?: boolean; veil?: boolean | 'fixed'; soft?: boolean; ghost?: boolean; home?: number; mark?: number }
/** one call of homes(), so that a painter can draw it with better windows */
export interface HomeWall { face: Face; u: Span; y0: number; rows: readonly string[]; h: number; back: number; seed?: number; mark?: number }
/** a thing a painter has a model for: its middle on the floor, and which way its front looks (0 along +z, a quarter turn along +x) */
export interface Mark { kind: string; at: P3; yaw: number; size?: P3; id?: string; recess?: number }
/** `veil`: small, but the lens stops at it all the same, as at a large cloth: a lamp on a post that stops it already */
export interface How { canopy?: CanvasRoof; veil?: boolean | 'fixed'; soft?: boolean; ghost?: boolean; drum?: boolean; rot?: Quat }

/** what colour the windows of a wall are, mostly: how far up to each */
export type Tint = 'amber' | 'white' | 'red' | 'green' | 'mixed';
const TINTS: Record<Tint, readonly (readonly [number, Shade])[]> = {
  amber: [[0.5, 'warm'], [0.84, 'dim'], [0.94, 'cold'], [1, 'jade']], white: [[0.5, 'cold'], [0.7, 'jade'], [0.85, 'dim'], [1, 'warm']], red: [[0.45, 'rose'], [0.8, 'dim'], [1, 'warm']],
  green: [[0.42, 'jade'], [0.62, 'cold'], [0.86, 'dim'], [1, 'warm']], mixed: [[0.3, 'warm'], [0.55, 'dim'], [0.76, 'cold'], [0.92, 'jade'], [1, 'rose']],
};
/** what people paint a house with */
const PAINT: readonly Shade[] = ['wall', 'wall', 'mint', 'blush', 'pale', 'ochre'];
const STOREY = 3.5;
/** the hole in the wall each kind of home has: from, to, over its floor */
const HOLE = (c: string, sill: number): readonly [number, number] | null => ('wLCcTsA'.replace('A', '').includes(c) ? [sill, sill + 1.45] : c === 'W' ? [sill, sill + 1.6] : c === 't' ? [0.55, 2.75] : 'BPSD'.includes(c) ? [0, 2.4] : c === 'G' ? [0.1, 2.6] : null);
/** the blocks of letters that are wall, as few as will do: bay from, bay to, row from, row to */
function solids(rows: readonly string[]): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  rows.forEach((row, k) => { for (let i = 0; i < row.length;) { if (row[i] === '.') { i++; continue; } let j = i; while (j < row.length && row[j] !== '.') j++; const n = rows[0].length / row.length, a = i * n, b = j * n, up = out.find((o) => o[0] === a && o[1] === b && o[3] === k); if (up) up[3] = k + 1; else out.push([a, b, k, k + 1]); i = j; } });
  return out;
}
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
  readonly walls: HomeWall[] = [];
  readonly marks: Mark[] = [];
  private readonly rng = new Rng('grey');

  // ---------------------------------------------------------------- boxes
  box(shade: Shade, x: Span, y: Span, z: Span, how: How = {}): void {
    const s = (a: Span): [number, number] => [(a[0] + a[1]) / 2, Math.abs(a[1] - a[0]) / 2], [cx, hx] = s(x), [cy, hy] = s(y), [cz, hz] = s(z);
    if (hx * hy * hz > 0) this.parts.push({ shade, x: cx, y: cy, z: cz, hx, hy, hz, ...how });
  }
  /** A separately drawn fitting that can hide the player. Keep it out of movement and navigation. */
  screen(x: Span, y: Span, z: Span, fixed = false): void {
    this.box('metal', x, y, z, { soft: true, ghost: true, veil: fixed ? 'fixed' : true });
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
    for (const [a, c] of platePanels(x, z, holes)) this.box(shade, a, [y - thick, y], c);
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
    // (and a lid over the crack where it meets the floor above: a body can slip into a seam)
    const high = up ? to : from, away = Math.sign(up ? to - from : from - to) * 0.5, lid: Span = [Math.min(high, high + away), Math.max(high, high + away)], lv: Span = [Math.max(y0, y1) - 0.35, Math.max(y0, y1)];
    if (along === 'x') this.box('floor', lid, lv, side, { ghost: true }); else this.box('floor', side, lv, lid, { ghost: true });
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
  private readonly lips: P3[] = [];
  /** A hold for the hook, an arm's length out from the lip of a floor. Say it before the rails are built: they open there. */
  lip(id: string, at: P3, way: readonly [x: number, z: number], far: number): void { const [x, y, z] = at; this.lips.push(at); this.hook(id, [x - way[0] * 0.6, y + 0.2, z - way[1] * 0.6], [x + way[0] * far, y, z + way[1] * far]); }
  /** Posts, a top rail, and a sheet of bars between; the body meets one thin wall. Open at a hold, over a kerb. */
  rail(a: P3, b: P3, o: { high?: number; gap?: number; shade?: Shade; solid?: boolean } = {}): void {
    const ll = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (ll > 0.05 && Math.abs(a[1] - b[1]) < 0.1) for (const [x, y, z] of this.lips) {
      const t = ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / ll, off = Math.abs((x - a[0]) * (b[2] - a[2]) - (z - a[2]) * (b[0] - a[0])) / ll;
      if (Math.abs(y - a[1]) > 0.3 || off > 0.5 || t < 0.01 || t > ll - 0.01) continue;
      const p = (d: number): P3 => { const k = Math.min(1, Math.max(0, d / ll)); return [a[0] + (b[0] - a[0]) * k, a[1], a[2] + (b[2] - a[2]) * k]; }, u = p(t - 0.8), v = p(t + 0.8);
      this.beam('trim', [u[0], a[1] + 0.12, u[2]], [v[0], a[1] + 0.12, v[2]], 0.12, 0.24); this.rail(a, u, o); this.rail(v, b, o); return;
    }
    const h = o.high ?? 1.05, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / (o.gap ?? 2.4))), up = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]], s = o.shade ?? 'rail';
    if (l < 0.05) return;
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; this.box(s, [x - 0.04, x + 0.04], [y, y + h], [z - 0.04, z + 0.04], { soft: true }); }
    this.beam(s, up(a, h), up(b, h), 0.09, 0.09, { soft: true });
    // (down a stair the sheet of it leans over: it is cut short by what would stick out past the posts at its ends, and no higher than its rail)
    const dy = b[1] - a[1], flat = l / Math.hypot(l, dy), lap = Math.min(0.45, ((h / 2) * Math.abs(dy) * flat) / (l * l)), on = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + dy * t + h / 2 + 0.03, a[2] + (b[2] - a[2]) * t];
    this.beam(o.solid ? s : 'bars', on(lap), on(1 - lap), 0.03, (h - 0.06) * flat, { soft: true });
    this.beam(s, up(a, h / 2), up(b, h / 2), 0.1, h, { ghost: true });
  }

  /** Whatever `draw` builds is the grey stand-in, and the collider, of one set piece. */
  mark(m: Mark, draw: () => void): void { const n = this.parts.length, w = this.walls.length; draw(); const k = this.marks.push(m) - 1; for (let i = n; i < this.parts.length; i++) this.parts[i].mark = k; for (let i = w; i < this.walls.length; i++) this.walls[i].mark = k; }

  /** Take away what shuts the ways to these Districts (marks of kind 'closed', their id the District's): they are built now. */
  openTo(ids: Iterable<string>): void {
    const open = new Set(ids), shut = (m?: number): boolean => m !== undefined && this.marks[m].kind === 'closed' && open.has(this.marks[m].id ?? '');
    for (let i = this.parts.length - 1; i >= 0; i--) if (shut(this.parts[i].mark)) this.parts.splice(i, 1);
    // (and its walls of homes: a painter draws those from the list, not from their parts)
    const now = new Map<number, number>(); this.walls.splice(0).forEach((w, i) => { if (!shut(w.mark)) now.set(i, this.walls.push(w) - 1); });
    for (const p of this.parts) if (p.home !== undefined) p.home = now.get(p.home);
  }

  /** A shop's canopy you can stand on, half way down from a roof's lip: roof to canopy to street, no fall over 4 m.
   *  `at`: the roof's edge over it; `way`: from the street into the roof, as for lip(); `y`: its top. */
  hop(at: P3, way: readonly [x: number, z: number], y: number, shade: Shade = 'red'): void {
    const p = (d: number, v: number): P3 => [at[0] - way[0] * d, v, at[2] - way[1] * d], k = way[0] ? [0, 1] : [1, 0];
    this.beam(shade, p(0.3, y - 0.07), p(2.1, y - 0.07), 3, 0.14); for (const u of [-1.4, 1.4]) { const a = p(0.35, y - 1.1), b = p(1.9, y - 0.14); this.beam('trim', [a[0] + k[0] * u, a[1], a[2] + k[1] * u], [b[0] + k[0] * u, b[1], b[2] + k[1] * u], 0.07, 0.07, { soft: true }); }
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
  bulb(x: number, y: number, z: number, top = y + 1, shade: Shade = 'lamp'): void { this.box('rail', [x - 0.015, x + 0.015], [y, top], [z - 0.015, z + 0.015], { soft: true }); this.drum(shade, x, [y - 0.16, y + 0.06], z, 0.11, { soft: true }); this.drum('trim', x, [y + 0.06, y + 0.14], z, 0.24, { soft: true }); }
  tank(x: number, y: number, z: number, r: number, h: number): void { this.drum('metal', x, [y, y + h], z, r); this.drum('trim', x, [y + h, y + h + 0.12], z, r * 0.6, { soft: true }); for (const k of [0.25, 0.6]) this.drum('trim', x, [y + h * k, y + h * k + 0.07], z, r + 0.03, { soft: true }); }
  /** rungs up a wall: a hook climbs it, so it is only seen */
  ladder(f: Face, u: number, v: Span, w = 0.3): void { for (const s of [-0.28, 0.28]) this.on(f, 'rail', [u + s - 0.03, u + s + 0.03], v, [w - 0.03, w + 0.03], { soft: true }); for (let y = v[0] + 0.3; y < v[1]; y += 0.5) this.on(f, 'rail', [u - 0.28, u + 0.28], [y, y + 0.05], [w - 0.02, w + 0.02], { soft: true }); }
  /** a lit sign box: across the wall, or sticking out of it */
  sign(f: Face, u: Span, v: Span, w: Span, shade: Shade = 'sign'): void { this.on(f, 'trim', [u[0] - 0.08, u[1] + 0.08], [v[0] - 0.08, v[1] + 0.08], [w[0], w[1] - 0.05]); this.on(f, shade, u, v, [w[0] - (u[1] - u[0] < 0.6 ? 0.02 : 0), w[1]], { soft: true }); }
  /** Things people leave along an edge, stacked deep: crates, tins, baskets, gas, tubs. One smooth block for the body. */
  clutter(f: Face, u: Span, y: number, deep: number, seed: number, high = 1.5): void {
    const r = new Rng(`clutter${seed}`), p = (x: number, w: number): [number, number] => (f.along === 'x' ? [x, f.at + f.out * w] : [f.at + f.out * w, x]);
    let top = 0.7;
    for (let x = u[0]; x < u[1] - 0.25;) {
      const w = Math.min(u[1] - x, r.range(0.5, 1.15)), d = deep * r.range(0.7, 1), m = x + w / 2, k = r.int(0, 6), h = r.range(0.45, high), [cx, cz] = p(m, d / 2), soft = { soft: true };
      if (k < 3) { let v = y; while (v < y + h) { const s = r.range(0.28, 0.5), i = r.range(0, 0.1); this.on(f, r.chance(0.25) ? 'red' : r.chance(0.3) ? 'cloth' : r.chance(0.4) ? 'metal' : 'wood', [x + i, x + w - 0.04 - i / 2], [v, v + s - 0.03], [i, d - i], soft); v += s; } top = Math.max(top, v - y); }
      else if (k === 3) { this.drum('metal', cx, [y, y + h * 0.9], cz, Math.min(w, d) / 2 - 0.02, soft); this.drum('trim', cx, [y + h * 0.5, y + h * 0.5 + 0.06], cz, Math.min(w, d) / 2, soft); top = Math.max(top, h * 0.9); }
      else if (k === 4) { this.on(f, 'wood', [x, x + w - 0.05], [y, y + 0.5], [0, d], soft); this.on(f, 'plant', [x + 0.05, x + w - 0.1], [y + 0.5, y + 0.6 + h * 0.6], [0.05, d - 0.05], soft); }
      else if (k === 5) { for (const s of [0.3, 0.72]) { const [a, c] = p(x + w * s, d * 0.55); this.drum(s < 0.5 ? 'red' : 'metal', a, [y, y + 1.05], c, w * 0.19, soft); this.drum('trim', a, [y + 1.05, y + 1.15], c, w * 0.08, soft); } top = Math.max(top, 1.05); }
      else { this.on(f, 'metal', [x, x + w - 0.05], [y, y + 0.95], [0, d], soft); this.on(f, 'trim', [x - 0.04, x + w], [y + 0.95, y + 1.02], [0, d + 0.04], soft); this.on(f, 'cloth', [x + 0.1, x + w - 0.2], [y + 1.02, y + 1.3], [0.1, d - 0.15], soft); top = Math.max(top, 1.1); }
      x += w;
    }
    this.on(f, 'wood', u, [y, y + top], [0, deep], { ghost: true });
  }
  /** an iron drain in the paving, for the eye */
  drain(along: 'x' | 'z', run: Span, at: number, y: number, wide = 0.34): void {
    const n = Math.round((run[1] - run[0]) / 1.6), l = (run[1] - run[0]) / n;
    for (let i = 0; i < n; i++) { const a: Span = [run[0] + i * l + 0.04, run[0] + (i + 1) * l - 0.04], c: Span = [at - wide / 2, at + wide / 2]; if (along === 'x') this.box('trim', a, [y, y + 0.015], c, { soft: true }); else this.box('trim', c, [y, y + 0.015], a, { soft: true }); }
  }
  /** a hold for the hook at a lip, and where it puts you down */
  hook(id: string, at: P3, land: P3): void { const v = (p: P3): Vec => ({ x: p[0], y: p[1], z: p[2] }); this.anchors.push({ id, ...v(at), land: v(land) }); }

  // ---------------------------------------------------------------- walls of homes
  /**
   * A wall of homes, drawn by hand as text: one string a storey, the top one first, one letter a bay.
   *   flat:       w small window   W wide window   t two tall slits   L small window, washing out   c cold white window
   *               T window under an awning   D door   s shutter   A blank with a cooler   # blank   . no wall at all
   *   balconies:  B bars   P concrete parapet   S sheet iron, washing over it
   *   out of the wall, 1 to 2 m:  C a caged window   G a whole balcony in a cage   X a room built on, glass all round
   * `lit`: how many of them have somebody home. `to`: stretch the storeys to end at this height.
   */
  homes(f: Face, u: Span, y0: number, rows: readonly string[], o: { back?: number; h?: number; to?: number; shade?: Shade; seed?: number; lit?: number; tint?: Tint; pipes?: boolean } = {}): void {
    const first = this.parts.length; this.walls.push({ face: f, u, y0, rows, h: o.to !== undefined ? (o.to - y0) / rows.length : o.h ?? STOREY, back: o.back ?? 3, seed: o.seed });
    this.tint = o.tint ?? 'amber';
    const h = o.to !== undefined ? (o.to - y0) / rows.length : o.h ?? STOREY, back = o.back ?? 3, deep = Math.min(0.7, back), r = new Rng(`homes${o.seed ?? `${f.at}${u[0]}${y0}`}`), wall = o.shade ?? r.pick(PAINT), lit = o.lit ?? 0.5, all = u[1] - u[0];
    if (back > deep) for (const [a, b, n, m] of solids(rows)) this.on(f, 'mass', [u[0] + (all * a) / rows[0].length, u[0] + (all * b) / rows[0].length], [y0 + (rows.length - m) * h, y0 + (rows.length - n) * h], [-back, -deep]);
    rows.forEach((row, k) => {
      const y = y0 + (rows.length - 1 - k) * h, n = row.length, bw = all / n, cut = row.includes('.') || n === 1;
      // (no storey lines up with the next: each is somebody else's work)
      const at = Array.from({ length: n + 1 }, (_, i) => u[0] + bw * i + (cut || i === 0 || i === n ? 0 : r.range(-0.16, 0.16) * bw)), sill = r.range(0.8, 1.1);
      for (let i = 0; i < n;) {
        const c = row[i], hole = HOLE(c, sill);
        let j = i + 1;
        while (j < n && row[j] !== '.' && c !== '.' && String(HOLE(row[j], sill)) === String(hole)) j++;
        if (c !== '.') {
          const run: Span = [at[i], at[j]];
          if (!hole) this.on(f, wall, run, [y, y + h], [-deep, 0]);
          else {
            const top = Math.min(hole[1], h - 0.4), holes: Span[] = [];
            for (let m = i; m < j; m++) { const w = at[m + 1] - at[m], half = Math.max(0.42, 'WG'.includes(row[m]) ? w / 2 - 0.3 : row[m] === 't' ? 0.75 : 'BPSD'.includes(row[m]) ? 0.6 : Math.min(w / 2 - 0.3, 0.62 + (m % 2) * 0.14)), mid = (at[m] + at[m + 1]) / 2 + r.range(-1, 1) * Math.max(0, w / 2 - half - 0.35) * 0.6; holes.push([mid - half, mid + half]); }
            if (hole[0] > 0) this.on(f, wall, run, [y, y + hole[0]], [-deep, 0]);
            this.on(f, wall, run, [y + top, y + h], [-deep, 0]);
            let from = run[0];
            for (const [a, b] of [...holes, [run[1], run[1]] as Span]) { this.on(f, wall, [from, a], [y + hole[0], y + top], [-deep, 0]); from = b; }
            for (let m = i; m < j; m++) this.bay(f, row[m], holes[m - i], [at[m], at[m + 1]], y, [hole[0], top], h, r, lit);
          }
          for (let m = i; m < j; m++) { if (row[m] === 'A') this.unit(f, (at[m] + at[m + 1]) / 2 + r.range(-0.4, 0.4), y + r.range(0.6, 1.9)); if (row[m] === 'X') this.built(f, [at[m] + 0.15, at[m + 1] - 0.15], y, h, r, lit); }
        }
        i = j;
      }
    });
    // what runs up it between the homes
    if (o.pipes !== false) for (let x = u[0] + r.range(1, 4); x < u[1] - 0.5; x += r.range(4.5, 9)) { const i = Math.floor(((x - u[0]) / all) * rows[0].length), top = rows.findIndex((w) => w[Math.min(w.length - 1, i)] === '.'); if (top < 0) { const a = r.range(0.06, 0.15); this.on(f, r.chance(0.3) ? 'rail' : 'metal', [x - a, x + a], [y0, y0 + rows.length * h], [0.06, 0.06 + a * 2], { drum: true, soft: true }); } }
    for (let i = first; i < this.parts.length; i++) this.parts[i].home = this.walls.length - 1;
  }
  private tint: Tint = 'amber';
  private glass(r: Rng, lit: number): Shade { const k = r.next() / lit; return k >= 1 ? 'dark' : TINTS[this.tint].find((t) => k < t[0])![1]; }
  private bay(f: Face, c: string, u: Span, all: Span, y: number, hole: readonly [number, number], h: number, r: Rng, lit: number): void {
    const m = (u[0] + u[1]) / 2, v: Span = [y + hole[0], y + hole[1]], pane: Shade = c === 'c' ? 'cold' : c === 's' ? 'metal' : c === 'D' ? 'wood' : 'TL'.includes(c) ? 'warm' : this.glass(r, 'BPSG'.includes(c) ? lit * 1.25 : lit);
    if (c === 't') { this.on(f, pane, [u[0], m - 0.2], v, [-0.7, -0.42]); this.on(f, pane, [m + 0.2, u[1]], v, [-0.7, -0.42]); this.on(f, 'slab', [m - 0.2, m + 0.2], v, [-0.7, 0]); } else this.on(f, pane, u, v, [-0.7, c === 's' || c === 'D' ? -0.15 : -0.42]);
    const p = (x: number, w: number, yy = y): P3 => (f.along === 'x' ? [x, yy, f.at + f.out * w] : [f.at + f.out * w, yy, x]);
    if (c === 'W' && r.chance(0.45)) this.on(f, 'metal', [u[0] - 0.15, u[1] + 0.15], [v[1] + 0.08, v[1] + 0.14], [0, 0.5], { soft: true });
    if ('wWt'.includes(c) && r.chance(0.28)) this.unit(f, m, v[0] - 0.85);
    if (c === 'T') this.awning(f, [u[0] - 0.35, u[1] + 0.35], y + 3, 0.95, r.chance(0.5) ? 'red' : 'metal', 0.35);
    if (c === 'L') { for (const x of [u[0], u[1]]) this.on(f, 'rail', [x - 0.02, x + 0.02], [y + 1.1, y + 1.14], [0, 0.9], { soft: true }); this.washing(p(u[0] - 0.5, 0.9, y + 1.1), p(u[1] + 0.5, 0.9, y + 1.1), 3, Math.round(m * 7 + y)); }
    if (c === 'C') {
      const a: Span = [u[0] - 0.25, u[1] + 0.25], b: Span = [y + 0.7, y + 2.8], o = 0.9;
      this.on(f, 'slab', a, [b[0] - 0.1, b[0]], [0, o]); this.on(f, 'metal', [a[0] - 0.1, a[1] + 0.1], [b[1], b[1] + 0.07], [0, o + 0.2]); this.cage(f, a, b, o);
      if (r.chance(0.6)) this.on(f, 'plant', [m - 0.5, m + 0.3], [b[0], b[0] + 0.5], [o - 0.4, o - 0.06], { soft: true });
    }
    if (c === 'G') {
      const a: Span = [all[0] + 0.12, all[1] - 0.12], o = 1.4;
      this.on(f, 'slab', a, [y - 0.2, y], [0, o]); this.on(f, 'wall', a, [y, y + 0.55], [o - 0.1, o]); this.on(f, 'metal', a, [y + h - 0.45, y + h - 0.37], [0, o + 0.12]); this.cage(f, a, [y + 0.55, y + h - 0.45], o); this.on(f, 'wall', a, [y, y + 0.55], [0, o], { ghost: true });
      this.washing(p(a[0] + 0.2, o - 0.3, y + h - 0.7), p(a[1] - 0.2, o - 0.3, y + h - 0.7), 3, Math.round(m * 3 + y));
    }
    if ('BPS'.includes(c)) this.balcony(f, [Math.max(all[0] + 0.1, u[0] - 0.8), Math.min(all[1] - 0.1, u[1] + 0.8)], y, 1.35, c === 'S' || r.chance(0.35), c === 'P' ? 'wall' : c === 'S' ? 'metal' : undefined);
  }
  private cage(f: Face, a: Span, b: Span, o: number): void { this.on(f, 'bars', a, b, [o - 0.03, o], { soft: true }); for (const x of a) this.on(f, 'bars', [x - 0.015, x + 0.015], b, [0, o], { soft: true }); for (const x of a) this.on(f, 'rail', [x - 0.04, x + 0.04], b, [o - 0.06, o + 0.02], { soft: true }); this.on(f, 'rail', a, b, [0, o], { ghost: true }); }
  /** a room built on to the wall: tin, boards and a band of glass, on two struts */
  private built(f: Face, u: Span, y: number, h: number, r: Rng, lit: number): void {
    const o = r.range(1.3, 2), skin: Shade = r.chance(0.4) ? 'metal' : r.chance(0.5) ? 'wood' : 'wall', pane = this.glass(r, lit * 1.4), top = y + h - 0.45;
    this.on(f, 'slab', u, [y - 0.15, y + 0.02], [0, o]); this.on(f, skin, u, [y + 0.02, y + 1.05], [0, o]); this.on(f, pane, [u[0] + 0.05, u[1] - 0.05], [y + 1.05, y + 2.2], [0, o - 0.06]); this.on(f, skin, u, [y + 2.2, top], [0, o]); this.on(f, 'metal', [u[0] - 0.15, u[1] + 0.15], [top, top + 0.08], [0, o + 0.25]);
    for (const x of [u[0] + 0.07, (u[0] + u[1]) / 2, u[1] - 0.07]) this.on(f, skin, [x - 0.07, x + 0.07], [y + 1.05, y + 2.2], [o - 0.08, o], { soft: true });
    const p = (x: number, w: number, v: number): P3 => (f.along === 'x' ? [x, v, f.at + f.out * w] : [f.at + f.out * w, v, x]); for (const x of [u[0] + 0.2, u[1] - 0.2]) this.beam('trim', p(x, 0, y - 1), p(x, o * 0.8, y - 0.15), 0.08, 0.08, { soft: true });
  }
  /** a balcony; you can stand on it. `skin`: a solid front in place of bars */
  balcony(f: Face, u: Span, y: number, out: number, washing = false, skin?: Shade): void {
    this.on(f, 'slab', u, [y - 0.22, y], [0, out]);
    const p = (x: number, w: number): P3 => (f.along === 'x' ? [x, y, f.at + f.out * w] : [f.at + f.out * w, y, x]);
    if (skin) { this.on(f, skin, u, [y, y + 1], [out - 0.12, out]); for (const x of [u[0] + 0.06, u[1] - 0.06]) this.on(f, skin, [x - 0.06, x + 0.06], [y, y + 1], [0, out - 0.12]); }
    else { this.rail(p(u[0] + 0.05, out - 0.06), p(u[1] - 0.05, out - 0.06), { gap: 4 }); for (const x of [u[0] + 0.05, u[1] - 0.05]) this.rail(p(x, 0), p(x, out - 0.06), { gap: 4 }); }
    if (washing) { const a = p(u[0], out), b = p(u[1], out); this.washing([a[0], y + 2.2, a[2]], [b[0], y + 2.2, b[2]], 4, Math.round(u[0] * 3 + y)); }
  }
  /** beams across under a ceiling whose belly is at `y` */
  beams(along: 'x' | 'z', run: Span, across: Span, y: number, every: number, deep = 0.8, wide = 0.6): void {
    for (let t = run[0] + every / 2; t < run[1]; t += every) if (along === 'x') this.box('slab', [t - wide / 2, t + wide / 2], [y - deep, y], across); else this.box('slab', across, [y - deep, y], [t - wide / 2, t + wide / 2]);
  }

  /** Solid building everywhere but in `air` (grown by `skin`, the depth of a wall with its windows), in as few blocks as will do. */
  fill(hull: readonly Span[], air: readonly (readonly [Span, Span, Span])[], skin = 0.78, sole = 0.35): void {
    const grown = air.map((b) => b.map((s, a) => { const g = a === 1 ? sole : skin; return [Math.max(hull[a][0], s[0] - g), Math.min(hull[a][1], s[1] + g)] as Span; }));
    const cuts = [0, 1, 2].map((a) => [...new Set([...hull[a], ...grown.flatMap((b) => [...b[a]])])].sort((p, q) => p - q)), [nx, ny, nz] = cuts.map((c) => c.length - 1), full = new Uint8Array(nx * ny * nz).fill(1), at = (i: number, j: number, k: number): number => (k * ny + j) * nx + i;
    for (const b of grown) { const r = b.map((s, a) => [cuts[a].indexOf(s[0]), cuts[a].indexOf(s[1])]); for (let k = r[2][0]; k < r[2][1]; k++) for (let j = r[1][0]; j < r[1][1]; j++) for (let i = r[0][0]; i < r[0][1]; i++) full[at(i, j, k)] = 0; }
    const all = (i0: number, i1: number, j0: number, j1: number, k0: number, k1: number): boolean => { for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) if (!full[at(i, j, k)]) return false; return true; };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (!full[at(i, j, k)]) continue;
      let i1 = i + 1, j1 = j + 1, k1 = k + 1;
      while (j1 < ny && all(i, i1, j1, j1 + 1, k, k1)) j1++;
      while (i1 < nx && all(i1, i1 + 1, j, j1, k, k1)) i1++;
      while (k1 < nz && all(i, i1, j, j1, k1, k1 + 1)) k1++;
      for (let c = k; c < k1; c++) for (let b = j; b < j1; b++) for (let a = i; a < i1; a++) full[at(a, b, c)] = 0;
      this.box('mass', [cuts[0][i], cuts[0][i1]], [cuts[1][j], cuts[1][j1]], [cuts[2][k], cuts[2][k1]]);
    }
  }
  /** what the hero meets */
  geo(spawn: Vec): PlaceGeo {
    const solids: Solid[] = this.parts.filter((p) => !p.soft).map(({ x, y, z, hx, hy, hz, rot }) => ({ x, y, z, hx, hy, hz, rot, tone: 'wall' }));
    // (a sheet of a metre and more each way; bars and people are seen past)
    const veils = this.parts.filter((p) => p.soft && (p.veil || (!SEEN_PAST.has(p.shade) && [p.hx, p.hy, p.hz].sort((a, b) => b - a)[1] >= 0.5)))
      .map(({ x, y, z, hx, hy, hz, rot, veil }) => ({ x, y, z, hx, hy, hz, rot, fixed: veil === 'fixed' }));
    return { solids, veils, anchors: this.anchors, updrafts: this.updrafts, labels: [], spawn };
  }
  get chance(): Rng { return this.rng; }
}

/** Keep openings in the paving, collision and underside in register. */
export function platePanels(x: Span, z: Span, holes: readonly (readonly [Span, Span])[]): [Span, Span][] {
  let rects: [Span, Span][] = [[x, z]];
  for (const [hx, hz] of holes) rects = rects.flatMap(([a, c]) => {
    const x0 = Math.max(a[0], hx[0]), x1 = Math.min(a[1], hx[1]), z0 = Math.max(c[0], hz[0]), z1 = Math.min(c[1], hz[1]);
    if (x0 >= x1 || z0 >= z1) return [[a, c]] as [Span, Span][];
    return ([[[a[0], x0], c], [[x1, a[1]], c], [[x0, x1], [c[0], z0]], [[x0, x1], [z1, c[1]]]] as [Span, Span][]).filter(([p, q]) => p[1] - p[0] > 1e-6 && q[1] - q[0] > 1e-6);
  });
  return rects;
}
