// Nobody is followed to a travel stop or a counter, in any open district; and no gang is kept asleep by that.
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS, settle } from '../../src/zone/city/district';
import { quietOf, type Ground } from '../../src/zone/grounds';

// (those that open only after a mission as well: a gang of Riverside slept through all of this, for only what is open from the start was looked at)
settle(() => true);
beforeAll(() => { vi.spyOn(console, 'warn').mockImplementation(() => undefined); }); afterAll(() => { vi.restoreAllMocks(); });
const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts'), far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** m: less than that round a stop, and whoever arrives has them on him at once */
const LEAST = 4;
/** Stops and counters with a gang so near that their quiet circle is smaller than LEAST. Whoever moves one of the two takes the line out */
const NEAR: readonly string[] = [];
for (const card of CARDS.filter((c) => c.open && `../../src/districts/${c.id}/zone.ts` in zones)) test(`${card.id}: quiet round its stops and counters`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = (made.zone ?? made.zoneNow?.())!, quiet = quietOf(zone), tight: string[] = [];
  for (const name of Object.keys(card.stops ?? {})) { const at = card.spots[name]?.at; if (at && !quiet.some((q) => far(q.at, at) < 0.1 && q.r >= LEAST)) tight.push(`${card.id}/${name}`); }
  expect(tight.filter((t) => !NEAR.includes(t))).toEqual([]);
});
/** m round each man of a gang, and round a patrol's whole walk, that no quiet ground may reach: whoever stands on it is left alone, so he would stand among them and no blow would fall.
 *  A stop or a counter needs no `quiet`: its circle comes by itself, and is smaller where a gang is near. One that a place names itself is never made smaller */
const ROOM = 1;
/** Gangs with a man that near to quiet ground today, though outside it. Whoever moves one of the two takes the line out */
const CLOSE: readonly string[] = [];
for (const card of CARDS.filter((c) => `../../src/districts/${c.id}/zone.ts` in zones)) test(`${card.id}: no quiet ground where a gang stands, open or shut`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = (made.zone ?? made.zoneNow?.())!, quiet = quietOf(zone), bad = new Set<string>();
  for (const c of zone.camps) for (const { at } of c.bands.flat()) for (const k of c.walks ? [0, 0.25, 0.5, 0.75, 1] : [0]) {
    const by = c.walks?.by ?? { x: 0, y: 0, z: 0 }, p = { x: at.x + by.x * k, y: at.y + by.y * k, z: at.z + by.z * k };
    for (const q of quiet) if (far(q.at, p) < q.r + (CLOSE.includes(c.id) ? 0 : ROOM)) bad.add(`${c.id}: ${far(q.at, p).toFixed(1)} m from ${q.name} (${q.at.x.toFixed(0)}, ${q.at.z.toFixed(0)}), which is quiet for ${q.r.toFixed(1)} m`);
  }
  expect([...bad]).toEqual([]);
});
