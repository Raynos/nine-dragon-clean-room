// A contract about one gang can be filled by that gang: whichever of its shifts stands there, beating all of them is enough. (In the Drains one asked for six and three came, and nobody ever comes back down there.)
// Those that say so in their words ("and those who come after", "two gangs"), or that count several gangs, ask for more on purpose: in the city the next men come at once.
import { expect, test } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import { settle } from '../../src/zone/city/district';
import { eliteOf, type Ground } from '../../src/zone/grounds';

const zones = import.meta.glob<Readonly<Record<string, unknown>>>('../../src/districts/*/zone.ts');
const isGround = (g: unknown): g is Ground => !!g && typeof g === 'object' && Array.isArray((g as Partial<Ground>).camps) && Array.isArray((g as Partial<Ground>).jobs);

test('no contract asks for more men than its gang has', async () => {
  settle(() => true); const short: string[] = []; let asked = 0;
  for (const load of Object.values(zones)) for (const [name, made] of Object.entries(await load())) {
    const g: unknown = typeof made === 'function' && name === 'zoneNow' ? (made as () => unknown)() : made; if (!isGround(g)) continue;
    for (const j of g.jobs) {
      if (j.work || j.deed || j.in || j.warden) continue;
      // (a leader counts as three, as in Grounds)
      const gangs = g.camps.map((c) => c.bands.map((b) => b.filter((f) => j.counts({ den: c.id, rank: eliteOf(f) ? 'elite' : 'common' } as unknown as Foe)).reduce((n, f) => n + (eliteOf(f) ? 3 : 1), 0))).filter((b) => b.some((n) => n > 0));
      const only = j.of === 1, more = /come after|two gangs/.test(j.text) || gangs.length > 1; if (more && !g.closed) continue; asked++;
      // (one that is on their leader alone brings the shift he leads)
      const least = more ? gangs.reduce((n, b) => n + Math.min(...b), 0) : gangs.length ? (only ? Math.max : Math.min)(...gangs[0]!) : 0; if (least < j.of) short.push(`${j.id} asks for ${j.of}, and ${least} may stand there`);
    }
  }
  expect(asked).toBeGreaterThan(60); expect(short).toEqual([]);
}, 110_000);
