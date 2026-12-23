// Nobody is followed to a travel stop or a counter, in any open district; and no gang is kept asleep by that.
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS } from '../../src/zone/city/district';
import { quietOf, type Ground } from '../../src/zone/grounds';

beforeAll(() => { vi.spyOn(console, 'warn').mockImplementation(() => undefined); }); afterAll(() => { vi.restoreAllMocks(); });
const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts'), far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** m: less than that round a stop, and whoever arrives has them on him at once */
const LEAST = 4;
/** Stops and counters with a gang so near that their quiet circle is smaller than LEAST. Whoever moves one of the two takes the line out */
const NEAR: readonly string[] = [];
for (const card of CARDS.filter((c) => c.open && `../../src/districts/${c.id}/zone.ts` in zones)) test(`${card.id}: quiet round its stops and counters, and every gang wakes`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = (made.zone ?? made.zoneNow?.())!, quiet = quietOf(zone), tight: string[] = [], asleep: string[] = [];
  for (const name of Object.keys(card.stops ?? {})) { const at = card.spots[name]?.at; if (at && !quiet.some((q) => far(q.at, at) < 0.1 && q.r >= LEAST)) tight.push(`${card.id}/${name}`); }
  for (const c of zone.camps) for (const f of c.bands.flat()) if (quiet.some((q) => far(q.at, f.at) < q.r)) asleep.push(`${c.id} at ${f.at.x}, ${f.at.z}`);
  expect(asleep).toEqual([]); expect(tight.filter((t) => !NEAR.includes(t))).toEqual([]);
});
