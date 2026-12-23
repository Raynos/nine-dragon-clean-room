// Sparrow Town's stairwell leads to its two streets and nowhere else: with every other opening shut, the way-finder's floors are flooded from the upper landing,
// and what it reaches outside lies in one of the two.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import { card, JOINS } from '../../src/districts/sparrow-town-steps/card';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { gateSolid, shuts } from '../../src/zone/city/edge';

const nav = new TileNav(), { min, max } = card.walk![0]!;
beforeAll(() => { const ways = new Ways(new Uint8Array(gunzipSync(readFileSync('src/zone/city/ways/' + now.city + '.ways'))).buffer); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); } });
it('one comes from each street to the other, and no further', () => {
  const up = { x: 189.3, y: 103.1, z: 190 }, down = { x: 189.3, y: 87.05, z: 191 };
  for (const [a, b] of [[up, down], [down, up]] as const) { const way = nav.path(a, b, 400_000) as readonly { x: number; y: number; z: number }[] | null, last = way?.at(-1); expect(last && Math.hypot(last.x - b.x, last.y - b.y, last.z - b.z), JSON.stringify(last)).toBeLessThan(1.2); }
  for (const w of card.ways!) if (!(JOINS as readonly string[]).includes(w.to)) { const s = shuts(gateSolid(w)); nav.close(s.min, s.max, w.to); }
  const inside = (p: { x: number; y: number; z: number }): boolean => p.x >= min.x && p.x <= max.x && p.y >= min.y - .5 && p.y <= max.y && p.z >= min.z && p.z <= 188;
  const start = nav.nearestId(card.spots.upper!.at, 2), seen = new Set([start]), all = [start], out: string[] = [];
  while (all.length) for (const g of [...nav.beside(all.pop()!)]) {
    if (g < 0 || seen.has(g) || nav.shut(g)) continue; seen.add(g); const p = nav.point(g); if (inside(p)) { all.push(g); continue; }
    if (!card.ways!.some((w) => (JOINS as readonly string[]).includes(w.to) && Math.abs(p.x - w.at.x) < w.wide / 2 + .3 && Math.abs(p.y - w.at.y) < 1)) out.push([p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', '));
  }
  expect(seen.size).toBeGreaterThan(500); expect(out).toEqual([]);
  // (and still from street to street with the others shut)
  const way = nav.path(up, down, 400_000) as readonly { x: number; y: number; z: number }[] | null, last = way?.at(-1); expect(last && Math.hypot(last.x - down.x, last.y - down.y, last.z - down.z)).toBeLessThan(1.2);
});
