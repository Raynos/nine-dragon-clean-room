// Which open districts a new player can walk to from the square, by the ways in their cards: between two that are open a way named by either side is free (only a shut one gets a
// shutter), unless a mission still locks it. The cards say it, not a body: that a way can really be walked is for tools/walks.
// OWED lists those he can't walk to yet. It only shrinks: whoever opens a way takes its lines out.
import { expect, it } from 'vitest';
import { CARDS, type Card } from '../../src/zone/city/district';

const OWED: readonly string[] = ['arch-foot', 'black-streets', 'coffin-row', 'drowned-market', 'engine-row', 'first-station', 'foundry', 'foundry-rolls', 'market-bank', 'riverside', 'riverside-street', 'sparrow-town', 'sparrow-town-below', 'sparrow-town-steps', 'temple-stair', 'temple-street'];
const open = CARDS.filter((c) => c.open), to = (a: Card, b: Card) => (a.ways ?? []).filter((w) => w.to === b.id);
/** the two walks round the New Tower's foot name no way: they run on into the bridges at both ends without a gate */
const ROUND = ['letter-walk', 'tower-walk'], ENDS = ['new-tower', 'station-road-bridge'], runsOn = (a: Card, b: Card): boolean => (ROUND.includes(a.id) && ENDS.includes(b.id)) || (ROUND.includes(b.id) && ENDS.includes(a.id));
const leads = (a: Card, b: Card): boolean => { if (runsOn(a, b)) return true; const all = [...to(a, b), ...to(b, a)]; return all.some((w) => !w.until && !all.some((v) => v.until && Math.hypot(v.at.x - w.at.x, v.at.y - w.at.y, v.at.z - w.at.z) < 12)); };
it('from the square he can walk to every open district that isn\'t owed', () => {
  const seen = new Set(['dragon-gate']), todo = [...seen]; while (todo.length) { const id = todo.pop()!, a = open.find((c) => c.id === id)!; for (const b of open) if (!seen.has(b.id) && leads(a, b)) { seen.add(b.id); todo.push(b.id); } }
  const not = open.map((c) => c.id).filter((id) => !seen.has(id)).sort(), locked = open.flatMap((c) => (c.ways ?? []).filter((w) => w.until).map((w) => `${c.id} to ${w.to} after ${w.until}`));
  console.log(`ON FOOT ${seen.size} of ${open.length} open cards; not: ${not.join(', ')}\nlocked: ${locked.join('; ')}`); expect(not).toEqual([...OWED].sort());
});
