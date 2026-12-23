// Each camp of an open district can be reached on foot from where he gets up in it: over the floors that were felt for the city that is out now
// (src/zone/city/ways, tools/zone/ways.mjs), with the same finder that shows enemies their way. A wall set before a gang shows here once they are felt anew.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { CARDS } from '../../src/zone/city/district';
import type { Ground } from '../../src/zone/grounds';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';

const { city } = JSON.parse(readFileSync('pages/city/now.json', 'utf8')) as { city: string }, DIR = 'src/zone/city/ways', part = (f: string): number => Number(/\.(\d+)\.ways$/.exec(f)?.[1] ?? 0);
const file = Buffer.concat(readdirSync(DIR).filter((f) => f.startsWith(`${city}.`)).sort((a, b) => part(a) - part(b)).map((f) => readFileSync(join(DIR, f)))), ways = new Ways(new Uint8Array(file).buffer), nav = new TileNav();
for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
/** (not through look.ts: that fetches pictures) */
/** Districts that lay a floor of their own on the way: the felt floors are the city's alone and end there, so he starts behind it. That the floor holds is for the district's own test.
 *  Hum Street: the grating over the gap in its gallery (tests/look/hum-street.test.ts) */
const BEHIND: Readonly<Record<string, string>> = { 'hum-street': 'stair' };
const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts'), open = CARDS.filter((c) => c.open && `../../src/districts/${c.id}/zone.ts` in zones);
test('there are open districts to walk', () => { expect(open.length).toBeGreaterThan(1); });
for (const card of open) test(`${card.id}: he gets to each of its camps on foot`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.(), { spots } = card, from = (spots[BEHIND[card.id] ?? 'rise'] ?? spots.start ?? spots.stop ?? Object.values(spots)[0])!.at;
  for (const { id, mark, bands } of zone?.camps ?? []) for (const [name, to] of [['its mark', mark], ...bands[0]!.map((f, i) => [`its foe ${i + 1}`, f.at] as const)] as const) {
    const way = nav.path(from, to, 400_000), end = way?.at(-1) as { x: number; y: number; z: number } | { at: { x: number; y: number; z: number } } | undefined, p = end && 'at' in end ? end.at : end;
    expect(p ? Math.hypot(p.x - to.x, p.z - to.z) < 2 && Math.abs(p.y - to.y) < 1.2 : null, `${id}, ${name}`).toBe(true);
  }
}, 60_000);
