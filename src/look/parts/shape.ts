// What every building part is drawn into: one growing mesh whose points say which scanned surface they wear, and beside
// it the panes of glass, the lights and the shut or open doorways the part brings along. Lengths are metres. A part is a
// plain function that draws round its own origin; `at` moves it to where it stands.
import * as THREE from 'three/webgpu';
import { bounded } from '../../draw/bounds';
import { SCANS, layerOf } from '../scans/scans';
import { Corners, Triangles } from './rows';

export type V3 = readonly [number, number, number];
/** Top surface and vertical depth of a framed sheet over a shop. */
export interface CanopyPanel { at: V3; yaw: number; wide: number; run: number; drop: number; depth: number; floor: 'metal' | 'wood' }

export interface Paint {
  /** a scanned surface, or 'plain' for a flat colour (tubes, lamp glass) */
  scan: string;
  /** multiplies the scan; for 'plain' it is the colour itself */
  tint?: readonly [number, number, number];
  /** how wet the rain makes it, 0 to 1 (out of the rain: 0) */
  wet?: number;
  /** how dirty, 0 to 1 */
  grime?: number;
  /** light of its own, 0 to 1 of the brightest tube */
  glow?: number;
  /** for 'plain' only: bare metal, 0 to 1. There `wet` says how polished it is */
  metal?: number;
  /** turn the picture a quarter, for boards and ribs that run the other way */
  turn?: boolean;
}
export interface Lamp { at: V3; colour: readonly [number, number, number]; power: number; reach: number; kind: 'sign' | 'lamp' | 'room'; /** no daylight reaches it: it burns by day too (src/look/light/light.ts, Source) */ inside?: true; /** it burns only while its street has no power */ spare?: true; /** one of a long row, such as the bulbs before each shop: of all these only the four nearest burn as real lamps (src/look/light/near.ts, FEW) */ few?: true }
export interface Pane { /** Eye and wall used to project an outside reflection. */ probe?: readonly [number,number,number,number]; at: V3; right: V3; up: V3; wide: number; tall: number; room: number; lit: number; /** a resident's place along the sill, 0..1 */ who?: number; colour?: readonly [number, number, number] }

/** metres to the edge above and below that mean "no edge near" */
const FAR = 60;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A painted or lit board that wears a word from src/look/signs.ts. `at` is its lower left corner. */
export interface Board { id: string; at: V3; right: V3; up: V3; wide: number; tall: number; glow: number }

interface Done { p: Float32Array; n: Int8Array; t: Float32Array; c: Uint8Array; s: Uint8Array; r: Float32Array; index: Uint16Array | Uint32Array }
const byte = (v: number): number => Math.min(255, Math.max(0, Math.round(v)));

export class Shape {
  private readonly all = new Corners(); private readonly index = new Triangles();
  /** The finished mesh, instead of the blocks above. Whoever draws on after `build()` gets them back */
  private done: Done | null = null;
  readonly lamps: Lamp[] = [];
  /** Filled only for districts that support a body on these sheets. */
  panels?: CanopyPanel[];
  /** Thin uprights that can stand between the lens and a face. */
  stems?: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[];
  readonly panes: Pane[] = [];
  readonly boards: Board[] = [];
  /** old bills pasted on walls: `id` is '0' to '11', a cell of painted/bills.webp */
  readonly bills: Board[] = [];
  private m = new THREE.Matrix4();
  private stack: THREE.Matrix4[] = [];
  private readonly v = new THREE.Vector3();
  /** while this is true nothing that is drawn gives light: tubes, lamps, windows and boards are there, and dark */
  dead = false;
  get triangles(): number { return (this.done ? this.done.index : this.index).length / 3; }

  /** Draw a part somewhere else: moved, turned about the upright by `turn` degrees (0 faces +z), and scaled along x by `flip`. */
  at(where: V3, turn: number, draw: () => void, lean?: THREE.Quaternion): void {
    this.stack.push(this.m.clone());
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn * Math.PI / 180);
    if (lean) q.multiply(lean);
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...where), q, new THREE.Vector3(1, 1, 1)));
    try { draw(); } finally { this.m = this.stack.pop()!; }
  }
  private move(a: V3): V3 { this.v.set(...a).applyMatrix4(this.m); return [this.v.x, this.v.y, this.v.z]; }
  private turn(a: V3): V3 { this.v.set(...a).transformDirection(this.m); return [this.v.x, this.v.y, this.v.z]; }

  lamp(l: Lamp): void { if (this.dead) return; this.lamps.push({ ...l, at: this.move(l.at) }); }
  panel(at: V3, wide: number, run: number, drop: number, depth: number, floor: CanopyPanel['floor'] = 'metal'): void {
    if (!this.panels) return;
    const [x, , z] = this.turn([0, 0, 1]);
    this.panels.push({ at: this.move(at), yaw: Math.atan2(x, z), wide, run, drop, depth, floor });
  }
  stem(at: V3, radius: number, high: number): void {
    const [x, y, z] = this.move([at[0], at[1] + high / 2, at[2]]);
    (this.stems ??= []).push({ x, y, z, hx: radius, hy: high / 2, hz: radius, yaw: 0 });
  }
  /** A window or a shop front: `at` is its lower left corner seen from outside. */
  pane(q: Omit<Pane, 'right' | 'up'> & { right?: V3; up?: V3 }): void {
    if (this.dead) q = { ...q, lit: 0 };
    this.panes.push({ ...q, at: this.move(q.at), right: this.turn(q.right ?? [1, 0, 0]), up: this.turn(q.up ?? [0, 1, 0]) });
  }

  bill(id: number, at: V3, size: number): void { this.bills.push({ id: String(id), at: this.move(at), right: this.turn([1, 0, 0]), up: this.turn([0, 1, 0]), wide: size, tall: size * .889, glow: 0 }); }
  board(b: Omit<Board, 'right' | 'up'>): void { this.boards.push({ ...b, glow: this.dead ? 0 : b.glow, at: this.move(b.at), right: this.turn([1, 0, 0]), up: this.turn([0, 1, 0]) }); }

  point(at: V3, normal: V3, u: number, v: number, paint: Paint, top = FAR, base = FAR): number {
    if (this.done) this.opens();
    const plain = paint.scan === 'plain', layer = plain ? 255 : layerOf(paint.scan), size = plain ? 1 : SCANS[layer].metres;
    const { x, y, z } = this.v.set(at[0], at[1], at[2]).applyMatrix4(this.m);
    const { x: a, y: b, z: c } = this.v.set(normal[0], normal[1], normal[2]).transformDirection(this.m);
    const tint = paint.tint, r = tint ? tint[0] : 1, g = tint ? tint[1] : 1, bl = tint ? tint[2] : 1;
    const { all } = this, q = all.room(), k = all.takes(), i = k * 3, j = k * 4, l = k * 2;
    if (Number.isFinite(x + y + z)) { q.p[i] = x; q.p[i + 1] = y; q.p[i + 2] = z; } else this.broken(at, paint);
    q.n[j] = Math.round(a * 127); q.n[j + 1] = Math.round(b * 127); q.n[j + 2] = Math.round(c * 127);
    q.t[l] = (paint.turn ? v : u) / size; q.t[l + 1] = (paint.turn ? u : v) / size;
    // (tints go to 2, so that a scan can be made lighter as well as darker)
    q.tint[i] = r / 2; q.tint[i + 1] = g / 2; q.tint[i + 2] = bl / 2; q.c[j] = byte(r / 2 * 255); q.c[j + 1] = byte(g / 2 * 255); q.c[j + 2] = byte(bl / 2 * 255); q.c[j + 3] = byte((paint.wet ?? 0) * 255);
    q.s[j] = layer; q.s[j + 1] = byte((paint.grime ?? .5) * 255); q.s[j + 2] = byte((this.dead ? 0 : paint.glow ?? 0) * 255); q.s[j + 3] = byte((paint.metal ?? 0) * 255);
    q.r[l] = Math.min(FAR, Math.max(0, top)); q.r[l + 1] = Math.min(FAR, Math.max(0, base));
    return all.length - 1;
  }
  private corners(a: number, b: number, c: number, d?: number, e?: number, f?: number): void { this.index.add(a, b, c); if (d !== undefined) this.index.add(d, e!, f!); }
  /** One point without a place spoils the bounds of everything it is merged with, and then whole streets vanish at the picture's edge. So a test stops at the part that made it; on the
   *  page the part is named once and the point falls on the one before it, so that nothing is drawn of it */
  private broken(at: V3, paint: Paint): void {
    const e = new Error(`a part in ${paint.scan} has a point without a place (${at.join(', ')}): look for a 0/0 or a missing number in its size`); if (typeof document === 'undefined') throw e; if (!this.told) console.error(e); this.told = true;
    const { all } = this, n = all.length - 1; if (!n) return; const was = all.of(n - 1).p, i = (n - 1 - all.from) * 3, now = [was[i]!, was[i + 1]!, was[i + 2]!], b = all.of(n); b.p.set(now, (n - all.from) * 3);
  }
  private told = false;
  tri(a: number, b: number, c: number): void { if (this.done) this.opens(); this.corners(a, b, c); }

  /** Four corners, anticlockwise from outside, from the lower left. `u0, v0` in metres say where the picture starts. */
  quad(a: V3, b: V3, c: V3, d: V3, paint: Paint, o: { u0?: number; v0?: number; top?: number; base?: number; normal?: V3; /** where each corner lies on the picture (metres), instead of u0 and v0 */ uv?: readonly (readonly [number, number])[] } = {}): void {
    const ab = sub(b, a), ad = sub(d, a), n = o.normal ?? unit(cross(ab, ad));
    const w = Math.hypot(ab[0], ab[1], ab[2]), h = Math.hypot(ad[0], ad[1], ad[2]), u = o.u0 ?? 0, v = o.v0 ?? 0;
    const upright = Math.abs(n[1]) < .5, top = o.top ?? (upright ? 0 : FAR), base = o.base ?? (upright ? 0 : FAR);
    const uv = o.uv;
    const i = this.point(a, n, uv ? uv[0]![0] : u, uv ? uv[0]![1] : v, paint, top + h, base);
    const j = this.point(b, n, uv ? uv[1]![0] : u + w, uv ? uv[1]![1] : v, paint, top + h, base);
    const k = this.point(c, n, uv ? uv[2]![0] : u + w, uv ? uv[2]![1] : v + h, paint, top, base + h);
    const l = this.point(d, n, uv ? uv[3]![0] : u, uv ? uv[3]![1] : v + h, paint, top, base + h);
    this.corners(i, j, k, i, k, l);
  }

  /**
   * A box from one corner to the other. `bevel` rounds its edges by that much with soft normals, so that they catch the
   * light: 44 triangles instead of 12 (36 below 2 cm, without the corners). `skip` leaves out faces nobody can see: any of "xXyYzZ" (small is the low side).
   */
  box(lo: V3, hi: V3, paint: Paint, o: { bevel?: number; skip?: string; top?: Paint; shift?: number } = {}): void {
    const b = Math.min(o.bevel ?? 0, (hi[0] - lo[0]) / 2.01, (hi[1] - lo[1]) / 2.01, (hi[2] - lo[2]) / 2.01), skip = o.skip ?? '';
    const [x, y, z] = lo, [X, Y, Z] = hi, s = o.shift ?? 0, up = o.top ?? paint;
    // each face, pulled in by the bevel
    if (!skip.includes('Z')) this.quad([x + b, y + b, Z], [X - b, y + b, Z], [X - b, Y - b, Z], [x + b, Y - b, Z], paint, { u0: s + x, v0: y });
    if (!skip.includes('z')) this.quad([X - b, y + b, z], [x + b, y + b, z], [x + b, Y - b, z], [X - b, Y - b, z], paint, { u0: s - X, v0: y });
    if (!skip.includes('X')) this.quad([X, y + b, Z - b], [X, y + b, z + b], [X, Y - b, z + b], [X, Y - b, Z - b], paint, { u0: s - Z, v0: y });
    if (!skip.includes('x')) this.quad([x, y + b, z + b], [x, y + b, Z - b], [x, Y - b, Z - b], [x, Y - b, z + b], paint, { u0: s + z, v0: y });
    if (!skip.includes('Y')) this.quad([x + b, Y, Z - b], [X - b, Y, Z - b], [X - b, Y, z + b], [x + b, Y, z + b], up, { u0: s + x, v0: -Z });
    if (!skip.includes('y')) this.quad([x + b, y, z + b], [X - b, y, z + b], [X - b, y, Z - b], [x + b, y, Z - b], paint, { u0: s + x, v0: z });
    if (!b) return;
    // the edges between faces: each corner keeps its face's own direction, so light rolls round
    const f = (px: number, py: number, pz: number, n: V3): number => this.point([px, py, pz], n, s + px + pz, py, py > (y + Y) / 2 ? up : paint, Y - py, py - y);
    const band = (a: V3, c: V3, na: V3, nc: V3, axis: 0 | 1 | 2, from: number, to: number): void => {
      const w = (q: V3, v: number): V3 => { const r = [...q] as [number, number, number]; r[axis] = v; return r; };
      const i = f(...w(a, from), na), j = f(...w(a, to), na), k = f(...w(c, to), nc), l = f(...w(c, from), nc);
      const face = cross(sub(w(a, to), w(a, from)), sub(w(c, to), w(a, from))), out: V3 = [na[0] + nc[0], na[1] + nc[1], na[2] + nc[2]];
      if (face[0] * out[0] + face[1] * out[1] + face[2] * out[2] > 0) this.corners(i, j, k, i, k, l); else this.corners(i, k, j, i, l, k);
    };
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) band([0, sy < 0 ? y + b : Y - b, 0].map((v, i) => i === 0 ? (sx < 0 ? x : X) : v) as unknown as V3, [sx < 0 ? x + b : X - b, sy < 0 ? y : Y, 0], [sx, 0, 0], [0, sy, 0], 2, z + b, Z - b);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) band([sx < 0 ? x : X, 0, sz < 0 ? z + b : Z - b], [sx < 0 ? x + b : X - b, 0, sz < 0 ? z : Z], [sx, 0, 0], [0, 0, sz], 1, y + b, Y - b);
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) band([0, sy < 0 ? y : Y, sz < 0 ? z + b : Z - b], [0, sy < 0 ? y + b : Y - b, sz < 0 ? z : Z], [0, sy, 0], [0, 0, sz], 0, x + b, X - b);
    // and the eight corners, from 2 cm up: below that nobody sees the hole
    if (b >= .02) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      if (+skip.includes(sx < 0 ? 'x' : 'X') + +skip.includes(sy < 0 ? 'y' : 'Y') + +skip.includes(sz < 0 ? 'z' : 'Z') > 1) continue;
      const px = sx < 0 ? x + b : X - b, py = sy < 0 ? y + b : Y - b, pz = sz < 0 ? z + b : Z - b, i = f(sx < 0 ? x : X, py, pz, [sx, 0, 0]), j = f(px, sy < 0 ? y : Y, pz, [0, sy, 0]), k = f(px, py, sz < 0 ? z : Z, [0, 0, sz]);
      if (sx * sy * sz > 0) this.corners(i, j, k); else this.corners(i, k, j);
    }
  }

  /**
   * A cross-section drawn along a line: rails, pipes, kerbs, curved streets. `section` is a list of [out, up] points, out
   * being to the right of the way it runs; a closed one comes back to its start. `soft` rounds its corners in the light.
   */
  sweep(section: readonly (readonly [number, number])[], line: readonly V3[], paint: Paint, o: { soft?: boolean; closed?: boolean; loop?: boolean; ends?: boolean; carry?: boolean } = {}): void {
    const n = line.length, m = section.length, closed = o.closed ?? true, last = closed ? m : m - 1;
    const frame = (i: number): { out: V3; up: V3; k: number } => {
      const at = (j: number): V3 => o.loop ? line[(j + n) % n] : line[Math.min(n - 1, Math.max(0, j))];
      const a = unit(sub(line[i], at(i - 1))), b = unit(sub(at(i + 1), line[i])), dir = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
      let out = cross(dir, [0, 1, 0]); if (Math.hypot(...out) < 1e-3) out = [1, 0, 0]; out = unit(out);
      // a mitre: wider at a corner, so that the pipe keeps its width
      return { out, up: unit(cross(out, dir)), k: 1 / Math.max(.4, Math.sqrt((1 + Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) / 2)) };
    };
    const frames = line.map((_, i) => frame(i));
    // a pipe or a neon tube may bend any way: carry its frame along, or it would flip and pinch where it passes the upright
    if (o.carry) for (let i = 0; i < n; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], dir = unit(sub(b, a)), was = i ? frames[i - 1].out : frames[0].out;
      const d = was[0] * dir[0] + was[1] * dir[1] + was[2] * dir[2], out = unit([was[0] - dir[0] * d, was[1] - dir[1] * d, was[2] - dir[2] * d]);
      frames[i] = { out, up: unit(cross(out, dir)), k: 1 };
    }
    const edge = (j: number): [number, number] => { const a = section[(j + m) % m], b = section[(j + 1 + m) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
    const area = section.reduce((s, a, i) => { const b = section[(i + 1) % m]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), side = closed && area < 0 ? -1 : 1;
    // The lay of a rope scales with its girth. Count whole repeats around
    // the actual polygon so the last yarn meets the first on a five-sided line.
    let lay = 1;
    if ((closed || o.loop) && paint.scan === 'rope-hemp') {
      let girth = 0;
      for (let j = 0; j < m; j++) {
        const a = section[j], b = section[(j+1)%m];
        girth += Math.hypot(a[0]-b[0], a[1]-b[1]);
      }
      const tile = SCANS[layerOf(paint.scan)].metres;
      if (girth > 0) lay = tile * Math.max(1, Math.round(girth/tile)) / girth;
      // On a post the rope ends meet, while the back of its section is
      // buried. Match the yarn at that visible seam instead.
      if (o.loop && !closed) {
        const length = line.reduce((s,p,i) => s + Math.hypot(...sub(p,line[(i+1)%n])), 0);
        if (length > 0) lay = tile * Math.max(1, Math.round(length*lay/tile)) / length;
      }
    }
    const put = (i: number, j: number, e: [number, number], u: number, v: number, h: number): number => {
      const { out, up, k } = frames[i], q = section[(j + m) % m], c = line[i];
      const at: V3 = [c[0] + out[0] * q[0] * k + up[0] * q[1], c[1] + out[1] * q[0] * k + up[1] * q[1], c[2] + out[2] * q[0] * k + up[2] * q[1]];
      return this.point(at, [(out[0] * e[0] + up[0] * e[1]) * side, (out[1] * e[0] + up[1] * e[1]) * side, (out[2] * e[0] + up[2] * e[1]) * side], u*lay, v*lay, paint, Math.abs(e[1]) < .5 ? h : FAR, FAR);
    };
    const high = Math.max(...section.map((q) => q[1]));
    let run = 0;
    const steps = o.loop ? n : n - 1;
    for (let i = 0; i < steps; i++) {
      const next = (i + 1) % n, long = Math.hypot(...sub(line[next], line[i]));
      let round = 0;
      for (let j = 0; j < last; j++) {
        const a = section[j], b = section[(j + 1) % m], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const e = edge(j), mean = (p: [number, number], q: [number, number]): [number, number] => { const l = Math.hypot(p[0] + q[0], p[1] + q[1]) || 1; return [(p[0] + q[0]) / l, (p[1] + q[1]) / l]; };
        const ea = o.soft ? mean(edge(j - 1), e) : e, eb = o.soft ? mean(e, edge(j + 1)) : e;
        const p = put(i, j, ea, run, round, high - a[1]), q = put(next, j, ea, run + long, round, high - a[1]), r = put(next, j + 1, eb, run + long, round + w, high - b[1]), s = put(i, j + 1, eb, run, round + w, high - b[1]);
        if (side > 0) this.corners(p, q, r, p, r, s); else this.corners(p, r, q, p, s, r);
        round += w;
      }
      run += long;
    }
    if (o.ends && closed && !o.loop) for (const [i, way] of [[0, -1], [n - 1, 1]] as const) {
      const { out, up } = frames[i], dir = unit(cross(up, out)), base = section.map((q) => { const c = line[i];
        return this.point([c[0] + out[0] * q[0] + up[0] * q[1], c[1] + out[1] * q[0] + up[1] * q[1], c[2] + out[2] * q[0] + up[2] * q[1]], [dir[0] * way, dir[1] * way, dir[2] * way], q[0], q[1], paint); });
      for (let j = 1; j < m - 1; j++) if ((way > 0) === (side > 0)) this.corners(base[0], base[j + 1], base[j]); else this.corners(base[0], base[j], base[j + 1]);
    }
  }

  /** A round pipe or bar. */
  tube(line: readonly V3[], radius: number, paint: Paint, sides = 8, ends = false): void {
    this.sweep(Array.from({ length: sides }, (_, i) => { const a = i / sides * Math.PI * 2; return [Math.cos(a) * radius, Math.sin(a) * radius] as const; }), line, paint, { soft: true, ends, carry: true });
  }

  /** The mesh. Points take 40 bytes each. */
  /** Paints over what was drawn since `from` (`points` at that time): `how` gets a point's scan, tint and place, and gives back what changes. */
  repaint(from: number, how: (scan: string, tint: readonly [number, number, number], at: V3) => { scan?: string; tint?: readonly [number, number, number]; grime?: number; wet?: number } | null): void {
    if (this.done) this.opens();
    for (let i = from; i < this.points; i++) {
      const { all } = this, b = all.of(i), at = i - all.from, x = at * 3, y = at * 4, z = at * 2, layer = b.s[y]!, old = layer === 255 ? 'plain' : SCANS[layer]!.id, q = how(old, [b.tint[x]! * 2, b.tint[x + 1]! * 2, b.tint[x + 2]! * 2], [b.p[x]!, b.p[x + 1]!, b.p[x + 2]!]); if (!q) continue;
      if (q.scan && q.scan !== old && layer !== 255) { const to = layerOf(q.scan), k = SCANS[layer]!.metres / SCANS[to]!.metres; b.s[y] = to; b.t[z]! *= k; b.t[z + 1]! *= k; }
      if (q.tint) for (let c = 0; c < 3; c++) { b.c[y + c] = byte(q.tint[c]! / 2 * 255); b.tint[x + c] = q.tint[c]! / 2; }
      if (q.wet !== undefined) b.c[y + 3] = byte(q.wet * 255); if (q.grime !== undefined) b.s[y + 1] = byte(q.grime * 255);
    }
  }
  /** every triangle there is, by its corners */
  each(f: (a: V3, b: V3, c: V3) => void): void { const { done, all, index } = this, of = (i: number): number => (done ? done.index[i]! : index.at(i)), at = (i: number): V3 => (done ? [done.p[i * 3]!, done.p[i * 3 + 1]!, done.p[i * 3 + 2]!] : ((b, k): V3 => [b.p[k]!, b.p[k + 1]!, b.p[k + 2]!])(all.of(i), (i - all.from) * 3)), n = (done ? done.index : index).length; for (let i = 0; i < n; i += 3) f(at(of(i)), at(of(i + 1)), at(of(i + 2))); }
  get points(): number { return this.done ? this.done.p.length / 3 : this.all.length; }

  /** The first geometry shares its arrays with the shape, a later one gets copies: so whoever changes a geometry builds its shape only once */
  build(): THREE.BufferGeometry {
    const first = !this.done, d = (this.done ??= this.closes()), of = <T extends Done[keyof Done]>(a: T): T => (first ? a : a.slice() as T);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(of(d.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(of(d.n), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(of(d.t), 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(of(d.c), 4, true));
    g.setAttribute('aSurf', new THREE.BufferAttribute(of(d.s), 4, true));
    g.setAttribute('aRun', new THREE.BufferAttribute(of(d.r), 2));
    g.setIndex(new THREE.BufferAttribute(of(d.index), 1));
    bounded(g);
    return g;
  }
  private closes(): Done {
    const { all, index } = this, n = all.length, d: Done = { p: all.joins('p', new Float32Array(n * 3)), n: all.joins('n', new Int8Array(n * 4)), t: all.joins('t', new Float32Array(n * 2)), c: all.joins('c', new Uint8Array(n * 4)), s: all.joins('s', new Uint8Array(n * 4)), r: all.joins('r', new Float32Array(n * 2)), index: index.joins(n > 65535 ? new Uint32Array(index.length) : new Uint16Array(index.length)) };
    all.clears(); return d;
  }
  private opens(): void {
    const d = this.done!, { all, index } = this, n = d.p.length / 3; this.done = null;
    for (let k = 0; k < n; k++) { const b = all.room(), i = all.takes(); b.p.set(d.p.subarray(k * 3, k * 3 + 3), i * 3); b.n.set(d.n.subarray(k * 4, k * 4 + 4), i * 4); b.t.set(d.t.subarray(k * 2, k * 2 + 2), i * 2); b.c.set(d.c.subarray(k * 4, k * 4 + 4), i * 4); b.s.set(d.s.subarray(k * 4, k * 4 + 4), i * 4); b.r.set(d.r.subarray(k * 2, k * 2 + 2), i * 2); for (let c = 0; c < 3; c++) b.tint[i * 3 + c] = d.c[k * 4 + c]! / 255; }
    for (let i = 0; i < d.index.length; i += 3) index.add(d.index[i]!, d.index[i + 1]!, d.index[i + 2]!);
  }
}
