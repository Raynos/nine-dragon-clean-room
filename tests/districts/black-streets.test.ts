// The first black street: forty doors that can be told apart, a gorge that hides no more of the city than it draws, and light that nobody hung up.
import { expect, test, vi } from 'vitest';
import { card } from '../../src/districts/black-streets/card';
import gorge from '../../src/districts/black-streets/gorge.json';
import { DOORS, Lights, MOST } from '../../src/districts/black-streets/lamps';
import { shapes } from '../../src/districts/black-streets/shapes';
import { BOX, CEILING, FLOOR, FRONTS, GORGE, before, windows } from '../../src/districts/black-streets/where';

test('forty doors, numbered downstream, none in another one\'s way', () => {
  const doors = FRONTS.flatMap((f) => f.doors.map((d) => ({ f, d }))); expect(doors.map(({ d }) => d.n)).toEqual(Array.from({ length: DOORS }, (_, i) => i + 1));
  for (const { f, d } of doors) { expect(Math.abs(d.x) + 0.5).toBeLessThanOrEqual(f.wide / 2); for (const w of windows(d)) expect(Math.abs(w.x) + w.wide / 2, `window of door ${d.n}`).toBeLessThanOrEqual(f.wide / 2 + 0.01); }
  const at = doors.map(({ f, d }) => before(f, d.x, 0.6)); at.forEach((a, i) => at.forEach((b, k) => { if (k > i) expect(Math.hypot(a[0] - b[0], a[2] - b[2]), `${i + 1} and ${k + 1}`).toBeGreaterThan(1); }));
});
test('what the city hides is what is drawn, all is in its box, and it costs no more than it may', () => {
  expect(card.covers![0]).toEqual(GORGE); expect(card.covers!.length).toBeLessThan(20); const made = shapes({ phone: false }), all = Object.values(made.look!.shapes); for (const s of all) expect(s.triangles).toBeGreaterThan(100);
  expect(all.reduce((n, s) => n + s.triangles, 0)).toBeLessThan(900_000); expect(gorge.rows).toContain(FLOOR); expect(CEILING + 0.6).toBe(gorge.rows[gorge.rows.indexOf(FLOOR) + 1]);
  expect(made.lamps, 'nothing hangs').toEqual([]); for (const m of Object.values(card.spots)) for (const k of ['x', 'y', 'z'] as const) { expect(m.at[k]).toBeGreaterThan(BOX.min[k]); expect(m.at[k]).toBeLessThan(BOX.max[k]); }
});
test('a lamp in a hand is told every picture, one put down once and back in the wide light, a lit window stays', () => {
  const l = new Lights(), hands = { carry: vi.fn(), putDown: vi.fn(), level: vi.fn() }; expect(l.lamps).toHaveLength(MOST + DOORS); const [a, b] = l.lanterns;
  for (let i = 0; i < 3; i++) { a!.hold(-54, 19, 100 + i); b!.stands(-54, 18, 110); l.draw(0.5); l.carries(hands); } expect(hands.carry.mock.calls.filter(([n]) => n === 0)).toHaveLength(3); expect(hands.carry.mock.calls.filter(([n]) => n === 1)).toHaveLength(1); expect(hands.putDown.mock.calls).toEqual([[1]]); expect(l.lamps[1]!.at[2]).toBe(110);
  l.light(12); for (let i = 0; i < 4; i++) { l.draw(0.5); l.carries(hands); } expect(l.burning(12)).toBe(true); expect(l.many).toBe(1); expect(hands.level.mock.calls.filter(([n, , grids]) => n === MOST + 11 && grids)).toHaveLength(1); expect(hands.level.mock.calls.filter(([n]) => n === MOST + 11).at(-1)![1]).toBeGreaterThan(0.9); l.dispose();
});
