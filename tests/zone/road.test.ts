// The way on foot as the arrow shows it: somebody who only ever goes straight at the next corner comes from the square to Red Door and back, over the floors the enemies walk on.
import { expect, it } from 'vitest';
import { CARDS } from '../../src/zone/city/district';
import { follows, gap, spot } from './follows';

it('leads up from the Night Market, round the railings of its stair', async () => { const up = await follows({ x: 8.2, y: 226.03, z: 88.55 }, spot('dragon-gate', 'stop')); expect(up.left, JSON.stringify(up)).toBeLessThan(3.1); });
it('leads from the square to Red Door, and back', async () => {
  const a = spot('dragon-gate', 'stop'), b = spot('red-door', 'stop'), there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.names).toContain('Station Road'); expect(there.names.at(-1)).toBe('Red Door');
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1);
}, 60_000);
// (a crack before the workshop's back door ended the floor there: he ran against a fence on Riverside with the arrow 160 m ahead, 23 December 2026)
it('leads along the whole of West Market, longer than the floors that are in, and back', async () => {
  const a = CARDS.find((c) => c.id === 'dragon-gate')!.spots.stop!.at, b = spot('kitchen-line', 'from the tables'), there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.steps).toBeLessThan(3000);
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1); expect(back.steps).toBeLessThan(3000);
}, 60_000);
it('leads from the quay along the river\'s bank into the Foundry and down to the Black Streets, and back', async () => {
  const a = CARDS.find((c) => c.id === 'riverside-street')!.joins![0]!.at, b = spot('black-streets', 'stop'), there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.names).toContain('The Foundry'); expect(there.steps).toBeLessThan(4000);
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1); expect(back.steps).toBeLessThan(4000);
}, 60_000);
// (at the slab between Temple Street and Lady Sung's street he ran to and fro without end, 23 December 2026: the floors didn't know it)
it('leads from the stair\'s foot over the slab to Lady Sung\'s street and down to the quay, and back', async () => {
  const a = spot('temple-street', 'north'), b = CARDS.find((c) => c.id === 'riverside-street')!.joins![0]!.at, there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.steps).toBeLessThan(1500);
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1);
}, 60_000);
// (Kitchen Line's card named a gate to the Hanging Village, 83 m below it, and the arrow led there, 23 December 2026)
it('leads to the nearest travel stop when nobody can walk to the goal, and says so', async () => {
  const stair = CARDS.find((c) => c.id === 'last-stair')! as { open?: true }, a = spot('kitchen-line', 'from the tables'), stop = spot('kitchen-line', 'stop'); delete stair.open;
  try { const there = await follows(a, spot('engine-row', 'stop'), stop); expect(gap(there.at, stop), JSON.stringify(there)).toBeLessThan(3.1); expect(there.names).toEqual(['a travel stop']); } finally { stair.open = true; }
}, 60_000);
