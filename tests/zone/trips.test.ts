// From district to district on foot, after nothing but the arrow. A new way may be shorter and still lead him where its floor breaks off: then a trip is lost that went well before it opened, and no
// test of the way itself says so. (road-all.test.ts asks only for the square.) Of the 500 trips as many are followed as it takes to go once over every step from one place to the next that any of them has.
//   ALL=1 npx vitest run tests/zone/trips.test.ts          every single one: a quarter of an hour
import { expect, it } from 'vitest';
import { CARDS } from '../../src/zone/city/district';
import { doors, road } from '../../src/zone/city/road';
import { follows, spot } from './follows';

/** each district once: its own first stop that is open */
const all = CARDS.filter((c) => c.open && !c.story && !c.partOf).flatMap((c) => { const n = Object.keys(c.stops ?? {}).find((k) => c.spots[k]); return n ? [{ id: c.id, n }] : []; }), gates = doors(CARDS, () => false);
const trips = all.flatMap((a) => all.filter((b) => b !== a).map((b) => { const by = road(spot(a.id, a.n), spot(b.id, b.n), CARDS, gates)?.map((d) => d.to) ?? null; return { from: a.id, to: b.id, a, b, by, steps: (by ?? []).map((id, i) => `${i ? by![i - 1] : a.id} ${id}`) }; }));
/** those with the most steps that no other has yet, one after the other */
const some = ((): typeof trips => { if (process.env.ALL) return trips; const left = new Set(trips.flatMap((t) => t.steps)), out: typeof trips = [], fresh = (t: (typeof trips)[number]): number => t.steps.filter((s) => left.has(s)).length; while (left.size) { const t = trips.reduce((x, y) => (fresh(y) > fresh(x) ? y : x)); out.push(t); for (const s of t.steps) left.delete(s); } return out; })();
it('there is a way from every district to every other', () => { expect(all.length).toBeGreaterThan(20); expect(trips.filter((t) => !t.by).map((t) => `${t.from} to ${t.to}`)).toEqual([]); });
// Keep this approach even when the sample above starts using another road through the market.
it('leaves the unreachable noodle keeper behind when the Sparrow Town gate comes into range', async () => {
  const goal = spot('sparrow-town', all.find(c => c.id === 'sparrow-town')!.n);
  const r = await follows({ x: 126.5, y: 64, z: 42.5 }, goal);
  expect(r.left, JSON.stringify(r)).toBeLessThan(3.1);
}, 120_000);
it.each(some)('$from to $to', async ({ a, b, by }) => { const r = await follows(spot(a.id, a.n), spot(b.id, b.n)); expect(r.left, `by way of ${by?.join(', ')}: ${JSON.stringify(r)}`).toBeLessThan(3.1); }, 120_000);
