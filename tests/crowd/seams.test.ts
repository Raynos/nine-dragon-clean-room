import { describe, expect, it } from 'vitest';
import { make, type Cast, type Wanted } from '../../src/crowd/cut';
import { INNER } from '../../src/crowd/near';
import { FAR } from '../../src/crowd/seams';
import { nightRoster, sunRoster } from '../../src/crowd/wardrobe';

const cloth = (b: Cast['body'], v: number): boolean => (v < b.head[0] || v >= b.head[1]) && b.mat[v] < 1.5;

describe('hems and wear', async () => {
  const night = nightRoster(24), who: readonly Wanted[] = [night[0], night[2], night[3], night[4], sunRoster(24)[2]], all = await Promise.all(who.map(async (o) => ({ o, b: (await make(o)).body })));

  it('says of every point of cloth how far its hem is, and of nothing else', () => {
    for (const { o, b } of all) for (let v = 0; v < b.mat.length; v++) {
      const d = b.uv1[v * 2]; if (!cloth(b, v) || d === INNER) continue;
      if (!(d >= 0 && d <= FAR + 1e-6)) throw new Error(`${o.key}: point ${v}, material ${b.mat[v]}: ${d}`);
    }
  });

  it('finds a hem at the end of a coat, and none in the middle of its back', () => {
    for (const { o, b } of all.slice(0, 3)) {
      const drawn = new Set(b.idx), skirt = Array.from({ length: b.mat.length - b.head[1] }, (_, k) => k + b.head[1]).filter((v) => cloth(b, v) && drawn.has(v)), low = Math.min(...skirt.map((v) => b.pos[v * 3 + 1]));
      const hem = skirt.filter((v) => b.pos[v * 3 + 1] < low + 0.004), up = skirt.filter((v) => b.pos[v * 3 + 2] < -0.08 && b.pos[v * 3 + 1] > low + 0.13 && b.pos[v * 3 + 1] < low + 0.2);
      expect(hem.length, o.key).toBeGreaterThan(3); expect(up.length, o.key).toBeGreaterThan(3);
      expect(Math.max(...hem.map((v) => b.uv1[v * 2])), `${o.key}: at the hem`).toBeLessThan(0.012);
      expect(Math.min(...up.map((v) => b.uv1[v * 2])), `${o.key}: above it, behind`).toBeGreaterThan(0.09);
    }
  });

  it('shows no seam where only the half underneath ends: whoever is near a hem gets to one along the cloth', () => {
    for (const { o, b } of all.slice(0, 3)) {
      const next = new Map<number, Set<number>>(), key = (v: number): number => (Math.round(b.pos[v * 3] * 1e4) * 73856093) ^ (Math.round(b.pos[v * 3 + 1] * 1e4) * 19349663) ^ (Math.round(b.pos[v * 3 + 2] * 1e4) * 83492791), is = new Map<number, number>();
      const one = (v: number): number => { const k = key(v), had = is.get(k); if (had === undefined) is.set(k, v); return had ?? v; };
      for (let t = 0; t < b.idx.length; t += 3) for (let k = 0; k < 3; k++) { const p = one(b.idx[t + k]), q = one(b.idx[t + ((k + 1) % 3)]); for (const [x, y] of [[p, q], [q, p]]) { const l = next.get(x) ?? new Set<number>(); next.set(x, l.add(y)); } }
      let near = 0, lost = 0;
      for (const v of next.keys()) {
        if (v < b.head[1] || !cloth(b, v) || b.uv1[v * 2] === INNER || b.uv1[v * 2] > 0.03) continue; near++;
        const way = new Map([[v, 0]]); for (const x of way.keys()) for (const y of next.get(x)!) { const l = way.get(x)! + Math.hypot(b.pos[x * 3] - b.pos[y * 3], b.pos[x * 3 + 1] - b.pos[y * 3 + 1], b.pos[x * 3 + 2] - b.pos[y * 3 + 2]); if (l < 0.09 && !way.has(y)) way.set(y, l); }
        if (![...way.keys()].some((x) => b.uv1[x * 2] >= 0 && b.uv1[x * 2] < 0.003)) lost++;
      }
      expect(near, o.key).toBeGreaterThan(10); expect(lost, o.key).toBe(0);
    }
  });

  it('lays a pattern evenly on a coat: no neighbour is far off in the picture that is near by on the body', () => {
    for (const { o, b } of all.slice(0, 3)) {
      let far = 0, n = 0;
      for (let t = 0; t < b.idx.length; t += 3) for (let k = 0; k < 3; k++) {
        const p = b.idx[t + k], q = b.idx[t + ((k + 1) % 3)]; if (p < b.head[1] || !cloth(b, p) || !cloth(b, q)) continue;
        const m = Math.hypot(b.pos[p * 3] - b.pos[q * 3], b.pos[p * 3 + 1] - b.pos[q * 3 + 1], b.pos[p * 3 + 2] - b.pos[q * 3 + 2]), u = Math.hypot(b.uv[p * 2] - b.uv[q * 2], b.uv[p * 2 + 1] - b.uv[q * 2 + 1]);
        n++; if (u > 2.2 * m + 0.012) far++;
      }
      expect(far / n, o.key).toBeLessThan(0.02);
    }
  });

  it('keeps the chest weave continuous up to the collar, with no cut down the sternum', () => {
    for (const { o, b } of all.slice(0, 3)) {
      const front = new Map<string, number>();
      let top = 0;
      for (let i = b.head[0]; i < b.head[1]; i++) top = Math.max(top, b.pos[i * 3 + 1]);
      for (let v = 0; v < b.head[0]; v++) {
        if (!cloth(b, v) || Math.abs(b.pos[v * 3]) > .0001 || b.pos[v * 3 + 2] < .035) continue;
        const height = b.pos[v * 3 + 1], u = b.uv[v * 2];
        if (height < top * .69 || Math.abs(height - b.uv[v * 2 + 1]) > .017) continue;
        const mm = [height, b.pos[v * 3 + 2]].map(n => Math.round(n * 1000)).join(), other = front.get(mm);
        if (other !== undefined) expect(Math.abs(u - other), o.key).toBeLessThan(.001);
        front.set(mm, u);
      }
      expect(front.size, o.key).toBeGreaterThan(4);
    }
  });

  it('leaves whatever somebody wears within sight of its own colour', () => {
    for (const { o, b } of all) for (let i = 0; i < b.dye.length; i += 4) {
      const most = Math.max(b.dye[i + 1], b.dye[i + 2], b.dye[i + 3]);
      if (!(most >= 0 && most < 2.2)) throw new Error(`${o.key}: ${most}`);
    }
  });
});
