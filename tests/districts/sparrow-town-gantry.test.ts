// Szeto's gantry under Sparrow Town's first street, as the street has it: her two places on the card, and which district one is in down there.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/sparrow-town/card';
import { SZETO } from '../../src/districts/sparrow-town/szeto';
import { spot } from '../../src/districts/sparrow-town/where';
import { card as below } from '../../src/districts/sparrow-town-below/card';
import { whose } from '../../src/zone/city/district';

test('the card names the two places on her gantry where her file has them', () => {
  { const c = card.spots.szeto!, m = SZETO.mark; for (const k of ['x', 'y', 'z'] as const) expect(c.at[k], k).toBeCloseTo(m.at[k], 2); expect(Math.cos(c.facing - m.facing)).toBeCloseTo(1, 3); }
  // (where he gets up again: past the cloth at the end, or the lens stands behind it, and never within her first blow)
  { const c = card.spots['szeto-in']!, m = SZETO.in, far = Math.hypot(c.at.x - m.at.x, c.at.z - m.at.z); expect(c.at.y).toBeCloseTo(m.at.y, 2); expect(far).toBeGreaterThan(3); expect(far).toBeLessThan(7.7); expect(Math.cos(c.facing - m.facing)).toBeCloseTo(1, 3); }
});
test('on her deck and in its net he is in this street, and on the dark stair under it he is there', () => {
  const at = (s: number, q: number, up: number) => { const [x, y, z] = spot(s, q, up); return { x, y, z }; }, stair = { ...below, open: true as const };
  for (const s of [8.2, 20, 32.8]) for (const [q, up] of [[7.2, -5.9], [11.5, -5.9], [9.3, -9]] as const) expect(whose(at(s, q, up), null, [card, stair])?.id, `${s} ${q} ${up}`).toBe('sparrow-town');
  for (const s of [3, 20, 50]) for (const up of [0, 2, 5.4]) expect(whose(at(s, 0, up - 16), null, [card, stair])?.id, `${s} ${up}`).toBe('sparrow-town-below');
  expect(whose(at(20, 0, .1), null, [card, stair])?.id).toBe('sparrow-town');
});
