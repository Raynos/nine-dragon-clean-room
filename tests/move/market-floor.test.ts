// Mission 1, the wreck: nobody falls out of the night market. Its floor is walked, a quarter of a metre at a time.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { market } from '../../src/look/market/market';
import { fits } from '../../src/move/feel-walls';
/** from where he lies, step by step: how many places his body can walk to, and where one of them lies at a drop */
async function walk(solids: readonly Solid[]) {
  const place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0.05, z: 0 } } as never), { phys } = place; phys.step();
  const S = 0.25, key = (i: number, k: number, y: number) => `${i},${k},${Math.round(y * 2)}`, seen = new Set<string>(), todo = [{ i: 0, k: 0, y: 0 }], holes: string[] = [];
  while (todo.length && seen.size < 60000) {
    const c = todo.pop()!, q = key(c.i, c.k, c.y); if (seen.has(q)) continue; seen.add(q); const x = c.i * S, z = c.k * S;
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = (c.i + di) * S, nz = (c.k + dk) * S, f = phys.cast(nx, c.y + 0.6, nz, 0, -1, 0, 300), y = f ? c.y + 0.6 - f.t : -999;
      if (f && f.t < 1e-3) continue; // inside something
      if (y > c.y + 0.55) continue; if (!fits(phys, nx, Math.max(y, c.y) + 0.05, nz)) continue;
      if (y < c.y - 3) { holes.push(`${nx.toFixed(2)} ${nz.toFixed(2)} from y ${c.y.toFixed(2)} down to ${y.toFixed(1)}`); continue; }
      todo.push({ i: c.i + di, k: c.k + dk, y });
    }
  }
  if (process.env.SAY) console.log('places he can walk to', seen.size, 'at a drop', holes.length, holes.slice(0, 5)); return { places: seen.size, holes };
}
it('has no hole he can walk into, from where he lies to the last corner of it', async () => {
  const { solids } = market().ground, r = await walk(solids); expect(r.places).toBeGreaterThan(1000); expect(r.places).toBeLessThan(60000); expect(r.holes).toEqual([]);
  // (and the walk does find one: the same hall without its floor, on a plate that ends 4 m from him)
  const cut = await walk([...solids.filter((q) => q.tone !== 'floor'), { tone: 'floor', x: 0, y: -0.5, z: 0, hx: 4, hy: 0.5, hz: 4 }]); expect(cut.holes.length).toBeGreaterThan(10);
}, 60000);
