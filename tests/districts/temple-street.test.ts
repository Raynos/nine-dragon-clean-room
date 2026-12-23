import { afterEach, expect, test } from 'vitest';
import { card } from '../../src/districts/temple-street/card';
import { people } from '../../src/districts/temple-street/people';
import { LEANS, held } from '../../src/districts/temple-street/rail';
import { edge, toCity, toHollow } from '../../src/districts/temple-street/where';
import { zone } from '../../src/districts/temple-street/zone';
import { CARDS, settle } from '../../src/zone/city/district';
import { Edge, closed } from '../../src/zone/city/edge';

const feet = [...people.stands.map((s) => ({ id: s.id, p: s.at })), ...people.rounds.flatMap((r) => r.along.map((p, i) => ({ id: `${r.id} ${i}`, p })))].map(({ id, p }) => ({ id, ...toHollow(p) }));
test('the rail holds whoever is in the air over it, and lets him go along it, back, and out on his hook', () => {
  for (let s = 1; s < 53; s += 2) for (const y of [0, 1.5, 4]) {
    const to = held(toCity(edge(s) - 0.3, y, s))!, at = toHollow(to); expect(at.q, `s ${s}`).toBeCloseTo(edge(s) - LEANS); expect(at.s).toBeCloseTo(s); expect(at.y).toBeCloseTo(y);
    expect(held(to)).toBeNull(); expect(held(toCity(edge(s) - 1.5, y, s))).toBeNull(); expect(held(toCity(edge(s) + 1, y, s))).toBeNull();
  }
});
test('nobody walks through a gate or over the rail', () => { for (const { id, q, s } of feet) { expect(s, id).toBeGreaterThan(4.4); expect(s, id).toBeLessThan(50.6); expect(q, id).toBeLessThan(edge(s) - 0.6); } });
test('nobody lives in the robbers\' bay', () => { const { min, max } = zone.camps[0]!.box; for (const { p, id } of people.stands.map((v) => ({ id: v.id, p: v.at }))) expect(p.x > min.x && p.x < max.x && p.z > min.z && p.z < max.z && (({ q, s }) => q > -8.4 && q < 3 && s > 27.6 && s < 36.2)(toHollow(p)), id).toBe(false); });

afterEach(() => settle(() => false));
test('it opens after mission 6: every spot is inside then, and both ends are shut', () => {
  settle((id) => id !== 'm6' && /^m[1-5]$/.test(id)); expect(CARDS.find((c) => c.id === card.id)!.open).toBeFalsy();
  settle((id) => /^m[1-6]$/.test(id)); const mine = CARDS.find((c) => c.id === card.id)!, e = new Edge([mine]); expect(mine.open).toBe(true);
  for (const [k, { at }] of Object.entries(mine.spots)) expect(e.inside(at), k).toBe(true); expect(closed([mine], () => true).length).toBe(3);
  expect(e.inside(toCity(0, -20, 20))).toBe(false); expect(e.inside(toCity(-3, 0, 70))).toBe(false);
});
