// From every open travel stop on foot to the square and back, after nothing but the arrow: no crack in the felt floor, no missing step and no stretch too long for it may leave him before a wall.
import { expect, it } from 'vitest';
import { CARDS } from '../../src/zone/city/district';
import { follows, spot } from './follows';

/** Not yet (23 December 2026): the way up the cliff from Kitchen Line to Hanging Village is unknown to the felt floors, and so is all behind it; at Cloud Gardens only the way there. Whoever mends one takes it out */
const NOT_YET: Readonly<Record<string, readonly ('to' | 'from')[]>> = { 'hanging-village': ['to', 'from'], 'engine-row': ['to', 'from'], 'cloud-gardens': ['from'] };
/* (a story's own place has no way on foot: the story takes him there) */ const all = CARDS.filter((c) => c.open && !c.story && c.id !== 'dragon-gate').flatMap((c) => Object.keys(c.stops ?? {}).filter((n) => c.spots[n]).map((n) => ({ id: c.id, n })));
it.each(all)('$id: to the square and back', async ({ id, n }) => {
  const a = spot('dragon-gate', 'stop'), b = spot(id, n), off = NOT_YET[id] ?? [];
  if (!off.includes('to')) { const r = await follows(b, a); expect(r.left, `to the square: ${JSON.stringify(r)}`).toBeLessThan(3.1); } if (!off.includes('from')) { const r = await follows(a, b); expect(r.left, `from it: ${JSON.stringify(r)}`).toBeLessThan(3.1); }
}, 60_000);
