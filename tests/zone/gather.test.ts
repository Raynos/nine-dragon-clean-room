// The people in the middle distance (src/zone/gather.ts), and every district that asks for some: never in a row, no two alike side by side, nobody near somebody
// who carries the same, and none of them where a gang waits for him.
import { expect, test } from 'vitest';
import type { Ground } from '../../src/zone/grounds';
import { ALIKE, GOODS, MOST, PHONE, apart, gather } from '../../src/zone/gather';
import { planOf, type People } from '../../src/zone/people';

const files = import.meta.glob<{ people: People }>('../../src/districts/*/people.ts'), zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts');
const line = [{ x: 0, y: 0, z: 0 }, { x: 14, y: 0, z: 0 }], none = { stands: [], rounds: [] };

test('walkers who pause at either end of one market aisle have separate places on its slope', () => {
  const incline = line.map(q => ({ ...q, y: q.x / 4 }));
  const { rounds } = gather(none, { places: [{ does: 'walks', along: incline, many: 5 }] });
  expect(rounds).toHaveLength(5);
  for (const end of [0, 1]) {
    const stops = rounds.map(r => r.along[end]).sort((a, b) => a.x - b.x);
    for (const [i, p] of stops.entries()) {
      expect(p.y).toBeCloseTo(p.x / 4);
      if (i) expect(p.x - stops[i - 1].x).toBeGreaterThan(.7);
    }
  }
  for (const r of rounds) expect(r.along[1].x - r.along[0].x).toBeGreaterThan(10);
});
/** the coat's hue, whatever it has faded to */
const hue = ([r, g, b]: readonly [number, number, number]): string => { const top = Math.max(r, g, b); return [r, g, b].map((v) => (v / top).toFixed(2)).join(' '); };

test('as many as asked for, no more than the cap, and fewer on a phone', () => {
  expect(gather(none, { places: [{ does: 'stands', along: line, many: 5 }] }).stands.length).toBe(5);
  const many = { places: [{ does: 'stands' as const, along: line, many: 20 }, { does: 'walks' as const, along: line, many: 20 }] }, full = gather(none, many), phone = gather(none, many, true);
  expect(full.stands.length + full.rounds.length).toBe(MOST); expect(phone.stands.length + phone.rounds.length).toBe(PHONE); expect(phone.stands.length).toBeGreaterThan(1); expect(phone.rounds.length).toBeGreaterThan(1);
});
test('they stand in uneven groups and not in a row', () => {
  const { stands } = gather(none, { places: [{ does: 'stands', along: line, many: 7 }] }), xs = stands.map((s) => s.at.x).sort((a, b) => a - b), gaps = xs.slice(1).map((x, i) => x - xs[i]!); expect(Math.min(...gaps)).toBeGreaterThan(0.45); expect(Math.max(...gaps)).toBeGreaterThan(1.5); expect(new Set(stands.map((s) => s.at.z.toFixed(2))).size).toBeGreaterThan(3);
});
for (const [path, get] of Object.entries(files)) test(`${path.split('/').at(-2)}: its crowd`, async () => {
  const { people } = await get(); if (!people?.crowd) return; const { stands, rounds } = gather(people, people.crowd), all = [...stands.map((s) => ({ id: s.id, at: [s.at], coat: hue(s.dye.coat as never), goods: undefined })), ...rounds.map((r) => ({ id: r.id, at: [...r.along], coat: hue(r.dye.coat as never), goods: r.carries }))];
  expect(all.length).toBeGreaterThan(0); expect(all.length).toBeLessThanOrEqual(24); expect(() => planOf(people, 'place')).not.toThrow();
  for (const [i, a] of stands.entries()) { for (const b of [...stands.slice(i + 1), ...people.stands]) expect(apart([a.at], [b.at]), `${a.id} and ${b.id}`).toBeGreaterThan(0.45); }
  // Only the most crowded stalls can justify a repeated coat.
  for (const a of all) { const near = all.filter((b) => b !== a && apart(a.at, b.at) < ALIKE / 2); if (near.length < 5) for (const b of near) expect(a.coat, `${a.id} and ${b.id}`).not.toBe(b.coat); }
  const carry = [...rounds.map((r) => ({ id: r.id, what: r.carries, along: r.along })), ...people.rounds.map((r) => ({ id: r.id, what: r.carries, along: r.along }))]; for (const a of carry.slice(0, rounds.length)) if (a.what) for (const b of carry) if (b !== a && b.what === a.what) expect(apart(a.along, b.along), `${a.id} and ${b.id}: ${a.what}`).toBeGreaterThan(GOODS - 2);
  const made = await zones[path.replace('people.ts', 'zone.ts')]?.(), zone = made?.zone ?? made?.zoneNow?.();
  // (a patrol's box is the whole street it walks: there 3.5 m stay free for it, as for him)
  for (const { id, mark: m, walks, box: { min, max } } of zone?.camps ?? []) for (const a of all) for (const p of a.at) if (walks) { const { x, z } = walks.by, k = Math.max(0, Math.min(1, ((p.x - m.x) * x + (p.z - m.z) * z) / (x * x + z * z))); expect(Math.hypot(p.x - m.x - x * k, p.z - m.z - z * k), `${a.id} on the way of ${id}`).toBeGreaterThan(1.75); } else expect(p.x > min.x && p.x < max.x && p.z > min.z && p.z < max.z && p.y > min.y - 1 && p.y < max.y, `${a.id} in ${id}`).toBe(false);
});
