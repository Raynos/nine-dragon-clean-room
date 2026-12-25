// The light of a block of the city, worked out cell by cell. No renderer here: a worker runs it and the tests read it.
//
//   lamps    each lamp lights the cells in its reach that it can see (round.ts), with the way it comes from
//   bounce   what those lamps and the sun throw on walls goes on from there: light is carried through the block along 24
//            ways, loses what walls stop and gains what they throw back
//   sky      the same 24 ways carry the sky down, so that every cell knows how much of the sky it sees: the depth of the city
//   sun      one more way, the sun's own: is the open air here in the sun?
//
// Every cell remembers how much a ray along x, y and z is stopped in it, so a thin floor stops what falls and lets pass what
// runs along it. A block inside a larger one starts at its edges with what the larger one has there.
//
// Cost, on a fast Mac while others worked: see tests/look/light. It never runs on the game's own thread.
import type { Boxes } from './boxes';
import { lookRound, reaches } from './round';

/** eight numbers a lamp: x, y, z, reach (m), red, green, blue times power (candela), and its circuit */
export const LAMP = 8;
export interface Block { cell: number; nx: number; ny: number; nz: number }
export interface Sun { /** towards it */ dir: readonly [number, number, number]; /** its light on a face turned to it */ colour: readonly [number, number, number] }
export interface Baked {
  /** the lowest cell, counted from 0 0 0 of the world */
  low: [number, number, number];
  /** half floats: lamp light, and the sun's share */
  lamps: Uint16Array<ArrayBuffer>;
  /** half floats: light thrown back by walls, and the sky's share */
  bounce: Uint16Array<ArrayBuffer>;
  /** bytes: the way the light comes from (0.5 is none), and how much of the zenith shows: where rain falls */
  way: Uint8Array<ArrayBuffer>;
  ms: number;
}

/** how much of the light on a wall comes back, on average: wet concrete, tile and dirt */
export const WALLS = 0.3;
export const WAYS: readonly (readonly [number, number, number])[] = Array.from({ length: 24 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 24, r = Math.sqrt(1 - y * y), a = i * 2.39996323 + 0.37; return [Math.cos(a) * r, y, Math.sin(a) * r] as const; });

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
/** a number from 0 to 60,000 as a half float */
export function half(v: number): number {
  if (!(v > 6e-5)) return 0; f32[0] = Math.min(v, 6e4);
  const b = u32[0]; return (((b >>> 23) - 112) << 10) | ((b >>> 13) & 1023);
}
const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** a piece of work that can stop at each `yield`, a fraction of a millisecond apart */
export type Steps<T> = Generator<undefined, T, undefined>;
/** all of it in one go */
export const atOnce = <T>(work: Steps<T>): T => { for (;;) { const r = work.next(); if (r.done) return r.value; } };

export class Baker {
  readonly n: number;
  low: [number, number, number] = [0, 0, 0];
  /** how much each cell stops along x, y and z, and how full it is */
  private readonly bx: Float32Array; private readonly by: Float32Array; private readonly bz: Float32Array; private readonly full: Float32Array;
  readonly lit: Float32Array; private readonly way: Float32Array; private readonly thrown: Float32Array;
  readonly back: Float32Array; readonly sky: Float32Array; readonly sun: Float32Array; readonly zenith: Float32Array;
  /** the sky along each way, for the block inside this one */
  private readonly ways: Uint8Array[] | null;
  private ready = false;

  constructor(readonly block: Block, private boxes: Boxes, private readonly round: Map<number, Float32Array>, private readonly outer?: Baker) {
    const n = (this.n = block.nx * block.ny * block.nz), f = (k = 1): Float32Array => new Float32Array(n * k);
    this.bx = f(); this.by = f(); this.bz = f(); this.full = f(); this.lit = f(3); this.way = f(4); this.thrown = f(3); this.back = f(3); this.sky = f(); this.sun = f(); this.zenith = f();
    this.ways = outer ? null : WAYS.map(() => new Uint8Array(n));
  }
  /** other boxes: something was built, or fell */
  stand(boxes: Boxes): void { this.boxes = boxes; this.ready = false; }

  private fill(): void {
    const { cell: c, nx, ny, nz } = this.block, [lx, ly, lz] = this.low, { bx, by, bz, full } = this, a = this.boxes.at;
    bx.fill(0); by.fill(0); bz.fill(0); full.fill(0);
    const x0 = lx * c, y0 = ly * c, z0 = lz * c, share = (lo: number, hi: number, at: number): number => Math.max(0, Math.min(hi, at + c) - Math.max(lo, at)) / c;
    for (const q of this.boxes.near(x0, y0, z0, x0 + nx * c, y0 + ny * c, z0 + nz * c)) {
      const o = q * 6, i0 = Math.max(0, Math.floor((a[o] - x0) / c)), i1 = Math.min(nx - 1, Math.floor((a[o + 3] - x0) / c)), j0 = Math.max(0, Math.floor((a[o + 1] - y0) / c)), j1 = Math.min(ny - 1, Math.floor((a[o + 4] - y0) / c)), k0 = Math.max(0, Math.floor((a[o + 2] - z0) / c)), k1 = Math.min(nz - 1, Math.floor((a[o + 5] - z0) / c));
      for (let k = k0; k <= k1; k++) { const fz = share(a[o + 2], a[o + 5], z0 + k * c); for (let j = j0; j <= j1; j++) { const fy = share(a[o + 1], a[o + 4], y0 + j * c); let v = (k * ny + j) * nx + i0; for (let i = i0; i <= i1; i++, v++) {
        const fx = share(a[o], a[o + 3], x0 + i * c); bx[v] += fy * fz; by[v] += fx * fz; bz[v] += fx * fy; full[v] += fx * fy * fz;
      } } }
    }
    for (let v = 0; v < this.n; v++) { if (bx[v] > 1) bx[v] = 1; if (by[v] > 1) by[v] = 1; if (bz[v] > 1) bz[v] = 1; if (full[v] > 1) full[v] = 1; }
  }

  private *lamps(lamps: Float32Array, power: Float32Array, burns?: Float32Array): Steps<void> {
    const { cell: c, nx, ny, nz } = this.block, [lx, ly, lz] = this.low, { lit, way, full } = this, x0 = (lx + 0.5) * c, y0 = (ly + 0.5) * c, z0 = (lz + 0.5) * c, near = (0.6 * c) ** 2;
    lit.fill(0); way.fill(0);
    for (let q = 0; q < lamps.length / LAMP; q++) {
      const o = q * LAMP, x = lamps[o], y = lamps[o + 1], z = lamps[o + 2], reach = lamps[o + 3], on = (power[lamps[o + 7]] ?? 1) * (burns?.[q] ?? 1);
      const i0 = Math.max(0, Math.ceil((x - reach - x0) / c)), i1 = Math.min(nx - 1, Math.floor((x + reach - x0) / c)), j0 = Math.max(0, Math.ceil((y - reach - y0) / c)), j1 = Math.min(ny - 1, Math.floor((y + reach - y0) / c)), k0 = Math.max(0, Math.ceil((z - reach - z0) / c)), k1 = Math.min(nz - 1, Math.floor((z + reach - z0) / c));
      if (i0 > i1 || j0 > j1 || k0 > k1 || on < 0.004) continue; yield;
      let map = this.round.get(q); if (!map) this.round.set(q, (map = lookRound(this.boxes, x, y, z, reach)));
      const r = lamps[o + 4] * on, g = lamps[o + 5] * on, b = lamps[o + 6] * on, grey = r * 0.3 + g * 0.55 + b * 0.15;
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = x0 + i * c - x, dy = y0 + j * c - y, dz = z0 + k * c - z, dd = dx * dx + dy * dy + dz * dz; if (dd >= reach * reach) continue;
        const v = (k * ny + j) * nx + i; if (full[v] > 0.97) continue;
        const w = dd / (reach * reach), e = ((1 - w * w) ** 2 / Math.max(dd, near)) * reaches(map, dx, dy, dz); if (e <= 0) continue;
        lit[v * 3] += r * e; lit[v * 3 + 1] += g * e; lit[v * 3 + 2] += b * e;
        const d = Math.sqrt(dd) + 0.2 * c, m = grey * e; way[v * 4] -= (dx / d) * m; way[v * 4 + 1] -= (dy / d) * m; way[v * 4 + 2] -= (dz / d) * m; way[v * 4 + 3] += m;
      }
    }
  }

  /**
   * Carry something through the block along one way, layer by layer. `edge` says what comes in at a cell beside the block, `at`
   * takes what arrives in each cell. Channels: red, green, blue thrown by walls (when `walls`), and one that walls only stop.
   */
  private *carry(d: readonly [number, number, number], walls: boolean, edge: (i: number, j: number, k: number, out: Float32Array) => void, at: (v: number, r: number, g: number, b: number, s: number) => void): Steps<void> {
    const { nx, ny, nz } = this.block, n = [nx, ny, nz], step = [1, nx, nx * ny], { bx, by, bz, thrown } = this, stop = [bx, by, bz];
    const ax = [Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])], a = ax[0] >= ax[1] && ax[0] >= ax[2] ? 0 : ax[1] >= ax[2] ? 1 : 2, u = a === 0 ? 1 : 0, w = a === 2 ? 1 : 2;
    const nu = n[u], nw = n[w], wide = nu + 2, su = step[u], sw = step[w], sa = step[a], du = -d[u] / ax[a], dw = -d[w] / ax[a], ku = ax[u] / ax[a], kw = ax[w] / ax[a], Ba = stop[a], Bu = stop[u], Bw = stop[w];
    let was = new Float32Array(wide * (nw + 2) * 4), now = new Float32Array(was.length); const e = new Float32Array(4), p = [0, 0, 0];
    const rim = (layer: number, into: Float32Array, all: boolean): void => { p[a] = layer; for (let y = -1; y <= nw; y++) for (let x = -1; x <= nu; x += all || y < 0 || y === nw ? 1 : nu + 1) { p[u] = x; p[w] = y; edge(p[0], p[1], p[2], e); into.set(e, ((y + 1) * wide + x + 1) * 4); } };
    const fu = Math.floor(du), fw = Math.floor(dw), tu = du - fu, tw = dw - fw, m00 = (1 - tu) * (1 - tw), m10 = tu * (1 - tw), m01 = (1 - tu) * tw, m11 = tu * tw, off = ((fw + 1) * wide + fu + 1) * 4, right = tu > 0 ? 4 : 0, up = tw > 0 ? wide * 4 : 0;
    const first = d[a] > 0 ? 0 : n[a] - 1, way = d[a] > 0 ? 1 : -1;
    rim(first - way, was, true);
    for (let l = 0, s = first; l < n[a]; l++, s += way) {
      for (let y = 0; y < nw; y++) {
        let v = s * sa + y * sw, o = y * wide * 4 + off, q = ((y + 1) * wide + 1) * 4;
        for (let x = 0; x < nu; x++, v += su, o += 4, q += 4) {
          let T = 1 - Ba[v] - Bu[v] * ku - Bw[v] * kw; if (T < 0) T = 0;
          const A = o + right, B = o + up, C = A + up, sk = was[o + 3] * m00 + was[A + 3] * m10 + was[B + 3] * m01 + was[C + 3] * m11;
          if (walls) {
            const r = was[o] * m00 + was[A] * m10 + was[B] * m01 + was[C] * m11, g = was[o + 1] * m00 + was[A + 1] * m10 + was[B + 1] * m01 + was[C + 1] * m11, b = was[o + 2] * m00 + was[A + 2] * m10 + was[B + 2] * m01 + was[C + 2] * m11, S = 1 - T;
            at(v, r, g, b, sk); now[q] = r * T + thrown[v * 3] * S; now[q + 1] = g * T + thrown[v * 3 + 1] * S; now[q + 2] = b * T + thrown[v * 3 + 2] * S;
          } else at(v, 0, 0, 0, sk);
          now[q + 3] = sk * T;
        }
      }
      rim(s, now, false);
      const t = was; was = now; now = t; yield;
    }
  }

  /** the larger block's cell at one of this block's */
  private around(i: number, j: number, k: number): number {
    const o = this.outer!, c = this.block.cell, b = o.block, f = (a: number, low: number, ol: number, on: number): number => Math.min(on - 1, Math.max(0, Math.floor(((a + low + 0.5) * c) / b.cell) - ol));
    return (f(k, this.low[2], o.low[2], b.nz) * b.ny + f(j, this.low[1], o.low[1], b.ny)) * b.nx + f(i, this.low[0], o.low[0], b.nx);
  }

  private *carried(sun: Sun): Steps<void> {
    const { n, lit, thrown, back, sky, zenith, way } = this, seen = this.sun, { ny } = this.block, o = this.outer;
    // the sun first: what it falls on throws it back too. (By the sides it comes in: more city stands there, but lower than the sun)
    if (sun.dir[1] > 0.02) yield* this.carry([-sun.dir[0], -sun.dir[1], -sun.dir[2]], false, (i, j, k, e) => { e[3] = o ? o.sun[this.around(i, j, k)] : 1; }, (v, _r, _g, _b, s) => { seen[v] = s; }); else seen.fill(0);
    const k = (WALLS / Math.PI) * 0.5;
    for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) thrown[v * 3 + c] = (lit[v * 3 + c] + seen[v] * sun.colour[c]) * k;
    yield* this.carry([0.06, -0.99, 0.04], false, (i, j, q, e) => { e[3] = o ? o.zenith[this.around(i, j, q)] : j >= ny ? 1 : 0; }, (v, _r, _g, _b, s) => { zenith[v] = s; });
    back.fill(0); sky.fill(0);
    let up = 0; for (const d of WAYS) up += Math.max(0, d[1]);
    for (let w = 0; w < WAYS.length; w++) {
      const d = WAYS[w], share = Math.max(0, d[1]) / up, keep = this.ways?.[w], part = Math.PI / WAYS.length;
      yield* this.carry([-d[0], -d[1], -d[2]], true, (i, j, q, e) => {
        if (o) { const v = this.around(i, j, q); e[0] = o.back[v * 3] / Math.PI; e[1] = o.back[v * 3 + 1] / Math.PI; e[2] = o.back[v * 3 + 2] / Math.PI; e[3] = d[1] > 0 ? o.ways![w][v] / 255 : 0; }
        // at the sides of the whole zone the city goes on, and hides the low sky
        else { e[0] = e[1] = e[2] = 0; e[3] = d[1] <= 0 ? 0 : j >= ny ? 1 : Math.min(1, Math.max(0, d[1] * 1.6 - 0.25)); }
      }, (v, r, g, b, s) => {
        back[v * 3] += r * part; back[v * 3 + 1] += g * part; back[v * 3 + 2] += b * part; sky[v] += s * share; if (keep) keep[v] = s * 255;
        const m = (r * 0.3 + g * 0.55 + b * 0.15) * part; way[v * 4] += d[0] * m; way[v * 4 + 1] += d[1] * m; way[v * 4 + 2] += d[2] * m; way[v * 4 + 3] += m;
      });
    }
  }

  /** the share of the sky round each lamp, the most within a cell of it (a lamp under an awning goes by the street before it), 0 to 1, or -1 outside this block: who burns by day is settled by it (hours.ts `burning`) */
  open(lamps: Float32Array): Float32Array {
    const { cell: c, nx, ny, nz } = this.block, [lx, ly, lz] = this.low;
    return Float32Array.from({ length: lamps.length / LAMP }, (_, q) => { const i = Math.floor(lamps[q * LAMP] / c) - lx, j = Math.floor(lamps[q * LAMP + 1] / c) - ly, k = Math.floor(lamps[q * LAMP + 2] / c) - lz; if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return -1;
      // (sideways only: the air above a roof says nothing of the room under it)
      let most = 0; for (let c = Math.max(0, k - 1); c <= Math.min(nz - 1, k + 1); c++) for (let a = Math.max(0, i - 1); a <= Math.min(nx - 1, i + 1); a++) { const v = (c * ny + j) * nx + a; if (this.full[v] < 0.6) most = Math.max(most, this.sky[v]); }
      return most; });
  }

  /**
   * How much sky stands open round each cell: the mean of the air in the three by three cells about it and those above, 0 to 255.
   * Whoever stands in a covered walk beside a wide drop looks out into the daylight all the same, and his eye goes by it.
   */
  airy(): Uint8Array<ArrayBuffer> { return atOnce(this.airing()); }
  *airing(): Steps<Uint8Array<ArrayBuffer>> {
    const { nx, ny, nz } = this.block, { sky, full } = this, to = new Uint8Array(this.n);
    for (let k = 0; k < nz; k++, yield) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let sum = 0, n = 0; for (let c = Math.max(0, k - 1); c <= Math.min(nz - 1, k + 1); c++) for (let b = j; b <= Math.min(ny - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(nx - 1, i + 1); a++) { const v = (c * ny + b) * nx + a; if (full[v] <= 0.6) { sum += sky[v]; n++; } }
      if (n) to[(k * ny + j) * nx + i] = Math.min(255, Math.round((sum / n) * 255));
    }
    return to;
  }

  /** The block with its lowest cell at `low`. The same place, lamps and hour always give the same numbers. */
  bake(low: [number, number, number], lamps: Float32Array, power: Float32Array, sun: Sun, burns?: Float32Array): Baked { return atOnce(this.baking(low, lamps, power, sun, burns)); }
  /** the same, a little at a time. Nobody may ask anything else of it in between */
  *baking(low: [number, number, number], lamps: Float32Array, power: Float32Array, sun: Sun, burns?: Float32Array): Steps<Baked> {
    const t = performance.now(), { nx, ny, nz } = this.block, { n, full, lit, back, sky, zenith, way } = this, seen = this.sun;
    if (!this.ready || low.some((v, i) => v !== this.low[i])) { this.low = [...low]; this.fill(); this.ready = true; yield; }
    yield* this.lamps(lamps, power, burns); yield* this.carried(sun);
    const A = new Uint16Array(n * 4), B = new Uint16Array(n * 4), C = new Uint8Array(n * 4), mean = new Float32Array(12), beside = [-1, 1, -nx, nx, -nx * ny, nx * ny];
    const take = (v: number, k: number): void => { mean[0] += lit[v * 3] * k; mean[1] += lit[v * 3 + 1] * k; mean[2] += lit[v * 3 + 2] * k; mean[3] += seen[v] * k; mean[4] += back[v * 3] * k; mean[5] += back[v * 3 + 1] * k; mean[6] += back[v * 3 + 2] * k; mean[7] += sky[v] * k; const m = way[v * 4 + 3]; if (m > 1e-7) { mean[8] += (way[v * 4] / m) * k; mean[9] += (way[v * 4 + 1] / m) * k; mean[10] += (way[v * 4 + 2] / m) * k; } mean[11] += zenith[v] * k; };
    for (let k = 0; k < nz; k++, yield) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = (k * ny + j) * nx + i; mean.fill(0);
      // inside a wall: what the air beside it has, so that a read between the two is the air's
      if (full[v] > 0.6) { let sum = 0; for (let q = 0; q < 6; q++) { const at = q >> 1; if (at === 0 ? (q ? i === nx - 1 : i === 0) : at === 1 ? (q & 1 ? j === ny - 1 : j === 0) : (q & 1 ? k === nz - 1 : k === 0)) continue; const u = v + beside[q], air = 1 - full[u]; if (air > 0.3) { take(u, air); sum += air; } } if (sum > 0) for (let q = 0; q < 12; q++) mean[q] /= sum; }
      else take(v, 1);
      // (kept by the cell's place in the world, so that the block may move without moving what is in it)
      const o = ((mod(k + low[2], nz) * ny + mod(j + low[1], ny)) * nx + mod(i + low[0], nx)) * 4;
      for (let q = 0; q < 4; q++) { A[o + q] = half(mean[q]); B[o + q] = half(mean[4 + q]); C[o + q] = q < 3 ? Math.round((mean[8 + q] * 0.5 + 0.5) * 255) : Math.round(mean[11] * 255); }
    }
    return { low: [...low], lamps: A, bounce: B, way: C, ms: performance.now() - t };
  }
}
