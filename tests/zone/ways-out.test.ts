// Out of every place that is open the floors lead to the square, or to a lift. A street without a travel stop, a story's yard for one, is asked for by no other test (road-all.test.ts goes from stop to stop), and out of the Medicine
// Yard the arrow led nobody: its stair wasn't among the floors that are felt ahead of time (24 December 2026).
import { expect, it } from 'vitest';
import { CARDS } from '../../src/zone/city/district';
import { all, gap, spot } from './follows';

/** where no way on foot is meant, and why */
const NOT: Readonly<Record<string, string>> = { 'first-station-wheels': 'its one way, the hall\'s doors, is shut until mission 12, and the floors are felt with the doors shut' };
/** the square, and either end of whatever he rides: the lower city goes up by lifts, and whether the arrow takes them is asked in road-all.test.ts */
const ENDS = [spot('dragon-gate', 'stop'), ...CARDS.filter((c) => c.open).flatMap((c) => c.rides ?? []).flat()].map((p) => all.nearest(p, 3)).filter((p) => !!p);
/** where he gets up after he was beaten, or else where he arrives, or whatever the card names first */
const from = (spots: (typeof CARDS)[number]['spots']) => spots.rise ?? spots.stop ?? Object.values(spots)[0];
it.each(CARDS.filter((c) => c.open && from(c.spots) && !NOT[c.id]).map((c) => c.id))('%s', (id) => {
  const { at } = from(CARDS.find((c) => c.id === id)!.spots)!, a = all.nearest(at, 2.5); expect(a, 'a floor under him').not.toBeNull();
  /* (the nearest first. A way longer than the usual limit is still one) */ const way = [...ENDS].sort((p, q) => gap(a!, p) - gap(a!, q)).some((end) => { const w = all.path(a!, end, Infinity); return !!w && gap(w.at(-1) ?? a!, end) < 1; }); expect(way, `no way out from ${JSON.stringify(at)}`).toBe(true);
}, 120_000);
// The city's own stairs up its towers: on some a spot of floor was missing where the stair meets its gallery, too narrow for the felt grid, and the arrow led nobody down (25 December 2026)
it.each([['Yard Stair', -97, 32, 175], ['Yard Stair, inside its gate', -98.5, 22, 185], ['Yard Stair, the second flight', -112, 32, 207.5], ['Scrap Yard', -74, 22, 172]] as const)('the landing at %s', (_, x, y, z) => {
  const a = all.nearest({ x, y, z }, 1.5); expect(a, 'a floor under him').not.toBeNull(); expect([...ENDS].sort((p, q) => gap(a!, p) - gap(a!, q)).some((end) => { const w = all.path(a!, end, Infinity); return !!w && gap(w.at(-1) ?? a!, end) < 1; })).toBe(true);
}, 120_000);
/** (The floors promised two leaps from the landing to the flight 4.7 m under it. The flight between catches him, he never came down there, and the arrow held him at the edge for good) */
it('from the top of Scrap Yard\'s stair the way down is the stair', () => {
  const a = all.nearest({ x: -58.6, y: 51, z: 144.5 }, 1)!, way = all.path(a, all.nearest({ x: -60, y: 12.7, z: 143 }, 2)!, Infinity); expect(way?.length).toBeGreaterThan(20); expect(way!.filter((p) => (p as { drop?: true }).drop && p.y > 44)).toEqual([]);
}, 120_000);
