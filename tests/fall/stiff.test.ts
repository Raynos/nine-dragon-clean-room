// The solver against a plain full sum, on small heaps of blocks joined at random, and after joints have gone.
import { describe, expect, it } from 'vitest';
import { Stiff, type Springs } from '../../src/fall/stiff';
import { dice, type Dice } from './cheats';

interface Heap { n: number; pos: number[]; ja: number[]; jb: number[]; s: Springs }
/** a grid of blocks, each joined to most of its neighbours and the lowest to the earth, by springs of any stiffness in any direction */
const heap = (d: Dice, [a, b, c]: [number, number, number]): Heap => {
  const pos: number[] = [], ja: number[] = [], jb: number[] = [], at = (x: number, y: number, z: number): number => x + a * (y + b * z), n = a * b * c; for (let z = 0; z < c; z++) for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { pos.push(4 * x + d(), 3 * y + d(), 4 * z + d()); const i = at(x, y, z); if (!y) { ja.push(-1); jb.push(i); } if (x && d() < .9) { ja.push(at(x - 1, y, z)); jb.push(i); } if (y && d() < .9) { ja.push(at(x, y - 1, z)); jb.push(i); } if (z && d() < .9) { ja.push(i); jb.push(at(x, y, z - 1)); } }
  const m = ja.length, s: Springs = { Ba: new Float64Array(18 * m), Bb: new Float64Array(18 * m), jf: new Float64Array(9 * m), kl: new Float64Array(6 * m), dg: new Float64Array(6 * n).fill(.01), on: new Uint8Array(m).fill(1) };
  for (let j = 0; j < m; j++) { const t = d() * 6, p = d() * 3, f = [[Math.cos(t) * Math.cos(p), Math.sin(p), Math.sin(t) * Math.cos(p)], [-Math.cos(t) * Math.sin(p), Math.cos(p), -Math.sin(t) * Math.sin(p)], [-Math.sin(t), 0, Math.cos(t)]], r = [d() * 2 - 1, d() * 2 - 1, d() * 2 - 1]; for (let q = 0; q < 6; q++) s.kl[6 * j + q] = 10 ** (2 + 3 * d()); f.forEach((e, q) => { s.jf.set(e, 9 * j + 3 * q); for (const B of [s.Ba, s.Bb]) B.set([...e, r[1] * e[2] - r[2] * e[1], r[2] * e[0] - r[0] * e[2], r[0] * e[1] - r[1] * e[0]], 18 * j + 6 * q); }); }
  return { n, pos, ja, jb, s };
};
/** the same by Gauss, all in one */
const plain = ({ n, ja, jb, s }: Heap, f: Float64Array): number[] => {
  const N = 6 * n, A = Array.from({ length: N }, (_, i) => { const r = new Array<number>(N + 1).fill(0); r[i] = s.dg[i]; r[N] = f[i]; return r; });
  ja.forEach((a, j) => { if (!s.on[j]) return; for (let q = 0; q < 6; q++) { const row: [number, number][] = []; for (const [i, B, g] of [[a, s.Ba, -1], [jb[j], s.Bb, 1]] as const) if (i >= 0) for (let c = 0; c < 6; c++) { const v = q < 3 ? B[18 * j + 6 * q + c] : c > 2 ? s.jf[9 * j + 3 * (q - 3) + c - 3] : 0; row.push([6 * i + c, g * v]); } for (const [x, v] of row) for (const [y, w] of row) A[x][y] += s.kl[6 * j + q] * v * w; } });
  for (let c = 0; c < N; c++) { let p = c; for (let r = c; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = c + 1; r < N; r++) { const k = A[r][c] / A[c][c]; if (k) for (let x = c; x <= N; x++) A[r][x] -= k * A[c][x]; } } const u = new Array<number>(N).fill(0); for (let r = N - 1; r >= 0; r--) { let v = A[r][N]; for (let x = r + 1; x < N; x++) v -= A[r][x] * u[x]; u[r] = v / A[r][r]; } return u;
};
const far = (a: ArrayLike<number>, b: ArrayLike<number>): number => { let w = 0, big = 0; for (let i = 0; i < a.length; i++) { w = Math.max(w, Math.abs(a[i] - b[i])); big = Math.max(big, Math.abs(b[i])); } return w / big; };

describe('how far stiff blocks on springs move', () => {
  for (const size of [[1, 1, 1], [2, 3, 1], [3, 3, 3], [5, 4, 2]] as [number, number, number][]) it(`${size.join(' x ')} blocks: as the plain sum says, also when joints have gone or turn`, () => {
    const d = dice(size[0] * 7 + size[1]), h = heap(d, size), S = new Stiff(h.n, h.pos, h.ja, h.jb, 3), f = Float64Array.from({ length: 6 * h.n }, () => d() * 20 - 10), u = new Float64Array(6 * h.n); S.factor(h.s); S.solve([f], [u]); expect(far(u, plain(h, f))).toBeLessThan(1e-7);
    for (let t = 0; t < 4; t++) { const j = Math.floor(d() * h.ja.length); if (d() < .5) h.s.on[j] = 0; else h.s.kl[6 * j + 4] = 0; S.touch(h.ja[j], h.jb[j]); const did = S.factor(h.s); expect(did).toBeGreaterThan(0); S.solve([f], [u]); expect(far(u, plain(h, f))).toBeLessThan(1e-7); }
  });
  it('and not when a change is kept from it', () => { const d = dice(4), h = heap(d, [3, 3, 2]), S = new Stiff(h.n, h.pos, h.ja, h.jb, 3), f = Float64Array.from({ length: 6 * h.n }, () => d()), u = new Float64Array(6 * h.n); S.factor(h.s); h.s.on[0] = 0; expect(S.factor(h.s)).toBe(0); S.solve([f], [u]); expect(far(u, plain(h, f))).toBeGreaterThan(1e-4); });
  it('three loads at once, or four, as one by one', () => { const d = dice(6), h = heap(d, [4, 3, 4]), S = new Stiff(h.n, h.pos, h.ja, h.jb, 3), f = [0, 1, 2, 3].map(() => Float64Array.from({ length: 6 * h.n }, () => d() - .5)), u = f.map((v) => v.slice()); S.factor(h.s); S.solve(f, u); f.forEach((v, i) => expect(far(u[i], plain(h, v)), `load ${i}`).toBeLessThan(1e-7)); });
  it('works out only what lies over a change', () => { const h = heap(dice(5), [6, 5, 6]), S = new Stiff(h.n, h.pos, h.ja, h.jb, 3); expect(S.factor(h.s)).toBe(S.fronts); S.touch(h.ja[40], h.jb[40]); const did = S.factor(h.s); expect(did).toBeGreaterThan(0); expect(did).toBeLessThan(S.fronts / 3); });
});
