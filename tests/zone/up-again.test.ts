// Whoever is beaten by a gang gets up on the floor where he fell, if the gang's own street has a place there: not in the one below because that is three metres nearer (the lock-up
// guards of the Night Market, 24 December 2026). A neighbour street on the same floor may be the nearer one.
import { expect, test } from 'vitest';
import { CARDS, settle } from '../../src/zone/city/district';
import { nearest } from '../../src/zone/city/marks';
import type { Ground } from '../../src/zone/grounds';

settle(() => true);
const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts'), open = CARDS.filter((c) => c.open && `../../src/districts/${c.id}/zone.ts` in zones);
test('he gets up on the floor where he was beaten', async () => {
  const out: string[] = []; let asked = 0;
  for (const { id: street, spots } of open) {
    const made = await zones[`../../src/districts/${street}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.(), own = spots.rise ?? spots.start ?? spots.stop;
    for (const { id, mark } of zone?.camps ?? []) { if (!own || Math.abs(own.at.y - mark.y) > 5) continue; asked++; const { at } = nearest(mark); if (Math.abs(at.y - mark.y) > 5) out.push(`${id}: ${Math.round(at.y - mark.y)} m up, at ${at.x}, ${at.y}, ${at.z}`); }
  }
  expect(asked).toBeGreaterThan(80); expect(out).toEqual([]);
}, 60_000);
