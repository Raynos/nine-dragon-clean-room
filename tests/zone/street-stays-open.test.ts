// What a district sets in shuts the floors round it once more in the page (src/zone/city/open.ts), a little wider than they were felt. A noodle counter 5 cm too far along closed Coffin Row's lower
// street that way: nobody saw it, he could walk past, and the arrow led him 76 m down to the river instead (24 December 2026, First Station to the square).
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS } from '../../src/zone/city/district';
import { placed } from '../../src/zone/city/bake';
import { shuts } from '../../src/zone/city/edge';
import type { Shapes } from '../../src/zone/city/shapes';
import { TileNav } from '../../src/ways/nav';
import { ways } from './follows';
import { streetWay } from './street-way';

const SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { eager: true, import: 'shapes' }), CELL = 64;
/** the cells round these boxes, so many cells further */
const floors = (from: Vec, to: Vec): string[] => [...ways.ids].filter((id) => { const [i, , k] = id.split(',').map(Number) as [number, number, number], x = -256 + i * CELL, z = -256 + k * CELL; return x + CELL > from.x - 40 && x < to.x + 40 && z + CELL > from.z - 40 && z < to.z + 40; });
const open = CARDS.filter((c) => c.open), solids = open.flatMap(({ id }) => { const s = SHAPES[`../../src/districts/${id}/shapes.ts`]; return s ? placed(s({ phone: false })) : []; });
for (const c of open.filter((q) => Object.keys(q.stops ?? {}).length)) it(`${c.id}: from its stop to its ways out, with all that stands there`, () => {
  const { id, box, stops, spots, ways: out = [], joins = [] } = c;
  const from = spots[Object.keys(stops!)[0]!]?.at; if (!from) return; const bare = new TileNav(), page = new TileNav(); for (const c of floors(box.min, box.max)) { const t = ways.tile(c as never); if (t) { bare.put(c as never, t); page.put(c as never, t); } }
  for (const b of solids) { if (b.x < box.min.x - 60 || b.x > box.max.x + 60 || b.z < box.min.z - 60 || b.z > box.max.z + 60) continue; const { min, max, on, core } = shuts(b); if (max.y > min.y) page.close(min, max, '', on, core); }
  // The flood gates at the foot of the market close its arches. The
  // proper route to the low road goes down outside via the bank.
  if (id === 'drowned-market') {
    for (const exit of out) {
      expect(streetWay(bare, from, exit.at)?.length ?? 0, 'bare ' + exit.to).toBeGreaterThan(0);
      expect(streetWay(page, from, exit.at)?.length ?? 0, 'dressed ' + exit.to).toBeGreaterThan(0);
    }
  }
  const gone: string[] = []; for (const w of [...out, ...joins]) { if (!open.some((c) => c.id === w.to)) continue; const at = { ...w.at }; if (bare.path(from, at) && !page.path(from, at)) gone.push(`${id} to ${w.to} at ${[at.x, at.y, at.z].map((n) => n.toFixed(1)).join(' ')}`); } expect(gone).toEqual([]);
}, 60_000);
