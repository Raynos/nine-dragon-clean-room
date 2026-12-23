// Which open districts a new player can walk to from the square, by the ways in their cards: between two that are open a way named by either side is free (only a shut one gets a
// shutter), unless a mission still locks it. The cards say it, not a body: that a way can really be walked is for tools/walks.
// OWED lists those he can't walk to yet. It only shrinks: whoever opens a way takes its lines out.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS, type Box } from '../../src/zone/city/district';
import { doors, long, otherEnd, road } from '../../src/zone/city/road';

/** the Hanging Village and what lies behind it: its way is the public stair at Kitchen Line's northern end, 250 to 325 (../../src/districts/cliff-stair, being built); and the freight yard, whose stair comes after it: until then only its travel stop leads there */
const OWED: readonly string[] = ['edge-gate-yard', 'engine-row', 'hanging-village', 'last-stair', 'steel-door'];
/** a hall behind one door of an open district, and the mission that opens this door: it waits by design, and is reached on foot after it */
const WAITS: Readonly<Record<string, string>> = { 'first-station-wheels': 'm12' };
const open = CARDS.filter((c) => c.open), gates = doors(CARDS, () => false), spot = (id: string, name: string) => CARDS.find((c) => c.id === id)!.spots[name]!.at;
const reached = (to: typeof gates): Set<string> => { const seen = new Set(['dragon-gate']), todo = [...seen]; while (todo.length) for (const w of to.get(todo.pop()!) ?? []) if (!seen.has(w.to)) { seen.add(w.to); todo.push(w.to); } return seen; };
it('from the square he can walk to every open district that isn\'t owed', () => {
  const seen = reached(gates), not = open.map((c) => c.id).filter((id) => !seen.has(id)).sort(), locked = open.flatMap((c) => (c.ways ?? []).filter((w) => w.until).map((w) => `${c.id} to ${w.to} after ${w.until}`));
  console.log(`ON FOOT ${seen.size} of ${open.length} open cards; not: ${not.join(', ')}\nlocked: ${locked.join('; ')}`); expect(not).toEqual([...OWED, ...Object.keys(WAITS)].sort());
  for (const [id, mission] of Object.entries(WAITS)) expect(reached(doors(CARDS, (m) => m === mission)).has(id), `${id} after ${mission}`).toBe(true);
});
// (Kitchen Line named the Hanging Village, 83 m over its gate, and Porters' Row the market halls, 200 m away: with both sides open neither had a shutter, 23 December 2026)
it('a gate without a shutter stands at the district that it names, or that one names it too', () => {
  const off = (p: Vec, b: Box): number => Math.hypot(...(['x', 'y', 'z'] as const).map((k) => Math.max(0, b.min[k] - p[k], p[k] - b.max[k]))), bad: string[] = [];
  for (const c of open) for (const w of c.ways ?? []) { const there = open.find((q) => q.id === w.to); if (!there || w.until || otherEnd(c, w, there)) continue; const d = Math.min(...(there.walk ?? [there.box]).map((b) => off(w.at, b))); if (d > 3) bad.push(`${c.id}: ${w.to} is ${d.toFixed(0)} m from the gate at ${[w.at.x, w.at.y, w.at.z].map((v) => v.toFixed(0)).join(', ')}`); }
  expect(bad).toEqual([]);
});
it('the way to Red Door goes round the locked tower and down the public stair, and back the same way', () => {
  const a = spot('dragon-gate', Object.keys(CARDS.find((c) => c.id === 'dragon-gate')!.stops!)[0]!), b = spot('red-door', 'stop'), there = road(a, b, CARDS, gates)!, ids = there.map((d) => d.to);
  expect(ids.slice(-3)).toEqual(['station-road-north', 'stair-to-red-door', 'red-door']); expect(ids).not.toContain('goodnight-bridge'); expect(ids.some((id) => id === 'letter-walk' || id === 'tower-walk'), ids.join()).toBe(true);
  expect(road(b, a, CARDS, gates)!.map((d) => d.to).reverse().slice(0, 1)).toEqual(['dragon-gate']); expect(long(a, there, b)).toBeGreaterThan(400);
  expect(road(a, a, CARDS, gates)).toEqual([]); const v = spot('hanging-village', 'stop'); expect(road(v, spot('engine-row', 'stop'), CARDS, gates), 'one can walk up to the row').not.toBe(null);
  const without = CARDS.map((c) => (c.id === 'last-stair' ? { ...c, open: undefined } : c)); expect(road(v, spot('engine-row', 'stop'), without, doors(without, () => false)), 'and nobody could without its stair').toBe(null);
});
it('a mission\'s lock bars a gate from both sides until it is done', () => {
  const box = (x: number) => ({ min: { x, y: 0, z: 0 }, max: { x: x + 10, y: 5, z: 10 } }), at = { x: 10, y: 0, z: 5 }, way = { at, facing: 0, wide: 3, high: 3 }, card = (id: string, x: number, more: object) => ({ id, name: id, open: true as const, box: box(x), spots: {}, ...more });
  const two = [card('one', 0, { ways: [{ ...way, to: 'two', until: 'm9' }] }), card('two', 10, { ways: [{ ...way, to: 'one' }] })] as never, p = { x: 2, y: 1, z: 5 }, q = { x: 18, y: 1, z: 5 };
  expect(road(p, q, two, doors(two, () => false))).toBe(null); expect(road(q, p, two, doors(two, () => false))).toBe(null); expect(road(p, q, two, doors(two, (id) => id === 'm9'))!.map((d) => d.to)).toEqual(['two']);
});
it('a lock on one end of a bridge bars the other end too, however long it is, and no other way between the two', () => {
  const box = (x: number) => ({ min: { x, y: 0, z: 0 }, max: { x: x + 10, y: 5, z: 200 } }), way = { facing: 0, wide: 3, high: 3 }, card = (id: string, x: number, ways: object[]) => ({ id, name: id, open: true as const, box: box(x), spots: {}, ways: ways.map((w) => ({ ...way, ...w })) });
  const cards = (more: boolean) => [card('one', 0, [{ at: { x: 10, y: 0, z: 5 }, to: 'two' }, ...(more ? [{ at: { x: 10, y: 0, z: 190 }, to: 'two' }] : [])]), card('two', 60, [{ at: { x: 60, y: 0, z: 5 }, to: 'one', until: 'm17' }, ...(more ? [{ at: { x: 60, y: 0, z: 190 }, to: 'one' }] : [])])] as never, p = { x: 2, y: 1, z: 5 }, q = { x: 68, y: 1, z: 5 };
  for (const [a, b] of [[p, q], [q, p]] as const) { expect(road(a, b, cards(false), doors(cards(false), () => false))).toBe(null); expect(road(a, b, cards(false), doors(cards(false), (id) => id === 'm17'))).toHaveLength(1); expect(road(a, b, cards(true), doors(cards(true), () => false))!.map((d) => d.at.z)).toEqual([190]); }
});
