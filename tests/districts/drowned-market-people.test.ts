import { expect, test } from 'vitest';
import { card } from '../../src/districts/drowned-market/card';
import { people } from '../../src/districts/drowned-market/people';
import { AT } from '../../src/districts/drowned-market/where';

const feet = [...people.stands.map((s) => ({ id: s.id, p: s.at })), ...people.rounds.flatMap((r) => r.along.map((p, i) => ({ id: `${r.id} ${i}`, p })))];
const from = (p: { x: number; z: number }): number => Math.hypot(p.x - AT.x, p.z - AT.z);

test('everybody stands on ring 1 or on the bridge, or in the hall outside of Madam Rain\'s circle', () => {
  for (const { id, p } of feet) { const r = from(p); if (p.y > 100) expect(r, id).toBeGreaterThan(24.9); else { expect(r, id).toBeGreaterThan(10.6); expect(r, id).toBeLessThan(29); } }
});
/** whose place a spot is */
const KEEPERS: Record<string, string> = { 'shop-keeper': 'trader-keeper', 'noodles-keeper': 'noodles-keeper' };
test('nobody stands in another, and only its keeper stands on a spot of the card', () => {
  for (const [k, id] of Object.entries(KEEPERS)) expect(people.stands.find((p) => p.id === id)?.at, id).toEqual(card.spots[k]!.at);
  const s = people.stands, keep = ['stop', 'shop', 'shop-keeper', 'noodles', 'noodles-keeper', 'story', 'contract', 'contract 2'];
  s.forEach((p, i) => { for (const q of s.slice(i + 1)) if (Math.abs(p.at.y - q.at.y) < 2) expect(Math.hypot(p.at.x - q.at.x, p.at.z - q.at.z), `${p.id} and ${q.id}`).toBeGreaterThan(0.6); });
  for (const { id, p } of s.map((q) => ({ id: q.id, p: q.at }))) for (const k of keep) { if (KEEPERS[k] === id) continue; const { at } = card.spots[k]!; if (Math.abs(at.y - p.y) < 2) expect(Math.hypot(at.x - p.x, at.z - p.z), `${id} at ${k}`).toBeGreaterThan(1.2); }
});
test('the camps have their 4 m', () => {
  for (const k of ['camp ring', 'camp hall']) for (const { id, at } of people.stands) { const c = card.spots[k]!.at; if (Math.abs(c.y - at.y) < 2) expect(Math.hypot(c.x - at.x, c.z - at.z), `${id} in ${k}`).toBeGreaterThan(4); }
});
