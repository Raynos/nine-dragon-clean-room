// From every gate, join and stop of an open district the arrow finds the way on foot to each of the others within 170 m, before its search gives up (src/zone/open/road.ts). The search counts floors, and
// the ground grows with every new district: on 24 December 2026 the 140,000 it had were no longer enough from the low road up the stair below Red Door, and the arrow pointed straight up through 128 m of
// rock (898ae7b0). It prints how near to the limit the dearest pair comes: once that is most of it, the search needs a better idea or more floors.
// On the server alone, or with GATES=1: it takes minutes.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS } from '../../src/zone/city/district';
import { all } from './follows';

/** as the arrow asks: floors at most, and m from him (road.ts) */ const MOST = 200_000, FAR = 170;
/** floors handed to the search at a time: so exactly is counted what it needs */ const PART = 1000;
const asked = (a: Vec, b: Vec): { found: boolean; floors: number } => { let found: boolean | null = null, n = 0; all.ask(a, b, (way) => { found = !!way?.length; }, true, MOST); while (found === null && n < 1000) { all.work(PART); n++; } return { found: !!found, floors: n * PART }; };
it.skipIf(!process.env.CI && !process.env.GATES)('from gate to gate the arrow finds its way before it gives up', () => {
  const lost: string[] = [], dear: { floors: number; what: string }[] = []; let pairs = 0;
  for (const c of CARDS.filter((q) => q.open)) {
    // (where the way between two of them is a lift or a hoist he rides, and no floor leads there)
    if (c.rides?.length) continue;
    const ends = [...(c.ways ?? []), ...(c.joins ?? [])].map(({ to, at }) => ({ n: to as string, at })).concat(Object.keys(c.stops ?? {}).flatMap((n) => (c.spots[n] ? [{ n, at: c.spots[n].at }] : [])));
    for (const a of ends) for (const b of ends) {
      if (a === b || Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y, a.at.z - b.at.z) >= FAR) continue; const p = all.nearest(a.at, 4), q = all.nearest(b.at, 4); if (!p || !q) continue;
      const { found, floors } = asked(p, q), what = `${c.id}: ${a.n} (${[a.at.x, a.at.y, a.at.z].map(Math.round).join(' ')}) to ${b.n}`; pairs++; if (!found) lost.push(what); else dear.push({ floors, what });
    }
  }
  dear.sort((x, y) => y.floors - x.floors); console.log(`${pairs} pairs; the dearest of at most ${MOST} floors: ${dear.slice(0, 5).map((d) => `${d.floors} ${d.what}`).join('; ')}`);
  expect(pairs).toBeGreaterThan(500); expect(lost).toEqual([]);
}, 900_000);
