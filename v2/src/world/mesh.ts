/** The greybox to look at: one plain vertex list a cell, no renderer in it. Walls merge into large faces. */
import type { BoxCol } from '../core/physics';
import { COL, corner, STOREY } from './columns';
import type { KitAnchor, Piece } from './kit';

export const TONES = ['wall', 'floor', 'place', 'link', 'deck', 'ledge', 'slot', 'piece', 'pipe', 'door', 'shop', 'rail', 'anchor', 'landmark', 'net'] as const;
export type Tone = (typeof TONES)[number];
/** `normal` and `tint` take four bytes a corner; the fourth of `tint` is the tone's place in TONES. */
export interface CellMesh { pos: Float32Array; normal: Int8Array; tint: Uint8Array; idx: Uint32Array }

const PAINT: Record<Tone, number> = {
  wall: 0xa39c90, floor: 0x77797d, place: 0x8b8578, link: 0x7d8890, deck: 0x6a655d, ledge: 0x8f8d86, slot: 0x817f79, piece: 0xb07a4a,
  pipe: 0x7f9187, door: 0x3d4a52, shop: 0xd9b063, rail: 0x50565a, anchor: 0x9aa7a2, landmark: 0xb5483a, net: 0xc9c0a4,
};
type P = readonly [number, number, number];

export class MeshMaker {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly tones: number[] = [];
  private readonly idx: number[] = [];

  /** `far`: leave out what is too small to see from over 64 m off */
  constructor(private readonly far = false) {}

  /** four corners, counter-clockwise from outside */
  quad(q: readonly P[], tone: Tone): void {
    const [a, b, , d] = q, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    const at = this.pos.length / 3, t = TONES.indexOf(tone);
    for (const p of q) { this.pos.push(p[0], p[1], p[2]); this.nor.push(Math.round((n[0] / l) * 127), Math.round((n[1] / l) * 127), Math.round((n[2] / l) * 127), 0); this.tones.push(PAINT[tone] >> 16, (PAINT[tone] >> 8) & 255, PAINT[tone] & 255, t); }
    this.idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }

  box(b: BoxCol, tone: Tone): void {
    const r = b.rot, yaw = r ? 2 * Math.atan2(r.y, r.w) : 0, c = Math.cos(yaw), s = Math.sin(yaw);
    const p = (x: number, y: number, z: number): P => [b.x + c * x * b.hx + s * z * b.hz, b.y + y * b.hy, b.z - s * x * b.hx + c * z * b.hz];
    this.quad([p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1)], tone);
    this.quad([p(-1, -1, 1), p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1)], tone);
    this.quad([p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)], tone);
    this.quad([p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)], tone);
    this.quad([p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], tone);
    this.quad([p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)], tone);
  }

  /** Every face of the solid that meets the air in this cell. The face belongs to the solid storey's cell. */
  shell(i0: number, j0: number, k0: number, n: number, kn: number, solid: (i: number, j: number, k: number) => boolean,
    ledge: (i: number, j: number, k: number) => 'ledge' | 'slot' | null): void {
    const X = (i: number): number => corner(i0) + i * COL, Z = (j: number): number => corner(j0) + j * COL, Y = (k: number): number => (k0 + k) * STOREY;
    const s = (i: number, j: number, k: number): boolean => solid(i0 + i, j0 + j, k0 + k);
    const mask = new Uint8Array(n * Math.max(n, kn));
    /** merges a slice of faces into rectangles; `emit` takes u0, v0, u1, v1 */
    const greedy = (w: number, h: number, emit: (a: number, b: number, c: number, d: number, m: number) => void): void => {
      for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
        const m = mask[v * w + u];
        if (!m) continue;
        let a = u + 1, b = v + 1;
        while (a < w && mask[v * w + a] === m) a++;
        grow: while (b < h) { for (let x = u; x < a; x++) if (mask[b * w + x] !== m) break grow; b++; }
        for (let y = v; y < b; y++) for (let x = u; x < a; x++) mask[y * w + x] = 0;
        emit(u, v, a, b, m);
      }
    };
    for (const d of [1, -1]) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) for (let k = 0; k < kn; k++) mask[k * n + j] = s(i, j, k) && !s(i + d, j, k) ? 1 : 0;
        const x = X(d > 0 ? i + 1 : i);
        greedy(n, kn, (a, b, c, e) => this.quad(d > 0
          ? [[x, Y(b), Z(c)], [x, Y(b), Z(a)], [x, Y(e), Z(a)], [x, Y(e), Z(c)]]
          : [[x, Y(b), Z(a)], [x, Y(b), Z(c)], [x, Y(e), Z(c)], [x, Y(e), Z(a)]], 'wall'));
        for (let j = 0; j < n; j++) for (let k = 0; k < kn; k++) mask[k * n + j] = s(j, i, k) && !s(j, i + d, k) ? 1 : 0;
        const z = Z(d > 0 ? i + 1 : i);
        greedy(n, kn, (a, b, c, e) => this.quad(d > 0
          ? [[X(a), Y(b), z], [X(c), Y(b), z], [X(c), Y(e), z], [X(a), Y(e), z]]
          : [[X(c), Y(b), z], [X(a), Y(b), z], [X(a), Y(e), z], [X(c), Y(e), z]], 'wall'));
      }
      for (let k = 0; k < kn; k++) {
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          let m = 0;
          if (s(i, j, k) && !s(i, j, k + d)) {
            const l = d > 0 ? ledge(i0 + i, j0 + j, k0 + k + 1) : null;
            m = d < 0 ? 1 : l === 'ledge' ? 2 : l === 'slot' ? 3 : 0;
          }
          mask[j * n + i] = m;
        }
        const y = Y(d > 0 ? k + 1 : k);
        greedy(n, n, (a, b, c, e, m) => this.quad(d > 0
          ? [[X(a), y, Z(b)], [X(a), y, Z(e)], [X(c), y, Z(e)], [X(c), y, Z(b)]]
          : [[X(a), y, Z(e)], [X(a), y, Z(b)], [X(c), y, Z(b)], [X(c), y, Z(e)]], m === 1 ? 'deck' : m === 2 ? 'ledge' : 'slot'));
      }
    }
  }

  rail(a: P, b: P): void {
    if (this.far) return;
    for (const [lo, hi] of [[0.95, 1.05], [0.5, 0.56]]) {
      const q: P[] = [[a[0], a[1] + lo, a[2]], [b[0], b[1] + lo, b[2]], [b[0], b[1] + hi, b[2]], [a[0], a[1] + hi, a[2]]];
      this.quad(q, 'rail'); this.quad([q[1], q[0], q[3], q[2]], 'rail');
    }
    const dx = (b[0] - a[0]) / COL, dz = (b[2] - a[2]) / COL, w = 0.04;
    const post: P[] = [[a[0], a[1], a[2]], [a[0] + dx * w * 2, a[1], a[2] + dz * w * 2], [a[0] + dx * w * 2, a[1] + 1.05, a[2] + dz * w * 2], [a[0], a[1] + 1.05, a[2]]];
    this.quad(post, 'rail'); this.quad([post[1], post[0], post[3], post[2]], 'rail');
  }
  /** a door 0.95 by 2.1 m, or a shop front 1.8 by 2.5 m, facing back along (-di, -dj) */
  front(x: number, y: number, z: number, di: number, dj: number, kind: 'door' | 'shop'): void {
    if (this.far) return;
    const w = kind === 'door' ? 0.475 : 0.9, h = kind === 'door' ? 2.1 : 2.5, foot = kind === 'door' ? 0 : 0.7;
    const tx = dj, tz = -di;
    this.quad([[x + tx * w, y + foot, z + tz * w], [x - tx * w, y + foot, z - tz * w], [x - tx * w, y + h, z - tz * w], [x + tx * w, y + h, z + tz * w]], kind);
  }
  piece(p: Piece): void {
    const yaw = -Math.atan2(p.az, p.ax);
    this.box({ x: p.x, y: p.y - p.thick / 2, z: p.z, hx: p.length / 2, hy: p.thick / 2, hz: p.width / 2, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }, p.kind === 'pipe' ? 'pipe' : 'piece');
    if (p.kind !== 'bridge') return;
    for (const s of [-1, 1]) {
      const off = (s * p.width) / 2, x = p.x - p.az * off, z = p.z + p.ax * off, h = p.length / 2;
      this.rail([x - p.ax * h, p.y, z - p.az * h], [x + p.ax * h, p.y, z + p.az * h]);
    }
  }
  anchor(a: KitAnchor): void {
    if (this.far) return;
    this.box({ x: a.x, y: a.y, z: a.z, hx: 0.16, hy: 0.16, hz: 0.16 }, 'anchor');
  }
  done(): CellMesh {
    return { pos: new Float32Array(this.pos), normal: new Int8Array(this.nor), tint: new Uint8Array(this.tones), idx: new Uint32Array(this.idx) };
  }
}
