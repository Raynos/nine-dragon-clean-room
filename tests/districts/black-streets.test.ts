// The first black street: forty doors that can be told apart, a gorge that hides no more of the city than it draws, and light that nobody hung up.
import { expect, test, vi } from 'vitest';
import { card } from '../../src/districts/black-streets/card';
import gorge from '../../src/districts/black-streets/gorge.json';
import { DOORS, Lights, MOST } from '../../src/districts/black-streets/lamps';
import { ACROSS } from '../../src/districts/black-streets/gorge';
import { DOWN, THEIRS } from '../../src/districts/black-streets/left';
import { HERE } from '../../src/districts/black-streets/nest';
import { CARRY, people } from '../../src/districts/black-streets/people';
import { shapes } from '../../src/districts/black-streets/shapes';
import { floors } from '../../src/districts/black-streets/floors';
import { ABOVE, BOX, CEILING, DECKS, FLOOR, FRONTS, GORGE, RAILS, UPPER, UP_RAILS, WAYS_IN, before, city, windows as panes } from '../../src/districts/black-streets/where';
import { windows } from '../../src/districts/black-streets/windows';
import { zone } from '../../src/districts/black-streets/zone';
import { Lit } from '../../src/life/windows';
import { quietOf } from '../../src/zone/grounds';
import save from '../../src/zone/parts/windows';

test('forty doors, numbered downstream, none in another one\'s way', () => {
  const doors = FRONTS.flatMap((f) => f.doors.map((d) => ({ f, d }))); expect(doors.map(({ d }) => d.n)).toEqual(Array.from({ length: DOORS }, (_, i) => i + 1));
  for (const { f, d } of doors) { expect(Math.abs(d.x) + 0.5).toBeLessThanOrEqual(f.wide / 2); for (const w of panes(d)) expect(Math.abs(w.x) + w.wide / 2, `window of door ${d.n}`).toBeLessThanOrEqual(f.wide / 2 + 0.01); }
  const at = doors.map(({ f, d }) => before(f, d.x, 0.6)); at.forEach((a, i) => at.forEach((b, k) => { if (k > i) expect(Math.hypot(a[0] - b[0], a[2] - b[2]), `${i + 1} and ${k + 1}`).toBeGreaterThan(1); }));
});
test('what the city hides is what is drawn, all is in its box, and it costs no more than it may', () => {
  expect(card.covers![0]).toEqual(GORGE); expect(card.covers!.length).toBeLessThan(20); const made = shapes({ phone: false }), all = Object.values(made.look!.shapes); for (const s of all) expect(s.triangles).toBeGreaterThan(100);
  expect(all.reduce((n, s) => n + s.triangles, 0)).toBeLessThan(900_000); expect(gorge.rows).toContain(FLOOR); expect(CEILING + 0.6).toBe(gorge.rows[gorge.rows.indexOf(FLOOR) + 1]);
  expect(made.lamps, 'nothing hangs').toEqual([]); for (const [id, m] of Object.entries(card.spots)) for (const k of ['x', 'y', 'z'] as const) { const box = /* (the hidden climb ends over it) */ id.startsWith('nest') ? HERE : BOX; expect(m.at[k], id).toBeGreaterThan(box.min[k]); expect(m.at[k], id).toBeLessThan(box.max[k]); }
});
test('a lamp in a hand is told every picture, one put down once and back in the wide light, a lit window stays', () => {
  const l = new Lights(), hands = { carry: vi.fn(), putDown: vi.fn(), level: vi.fn() }; expect(l.lamps).toHaveLength(MOST + DOORS); const [a, b] = l.lanterns;
  for (let i = 0; i < 3; i++) { a!.hold(-54, 19, 100 + i); b!.stands(-54, 18, 110); l.draw(0.5); l.carries(hands); } expect(hands.carry.mock.calls.filter(([n]) => n === 0)).toHaveLength(3); expect(hands.carry.mock.calls.filter(([n]) => n === 1)).toHaveLength(1); expect(hands.putDown.mock.calls).toEqual([[1]]); expect(l.lamps[1]!.at[2]).toBe(110);
  l.light(12); for (let i = 0; i < 4; i++) { l.draw(0.5); l.carries(hands); } expect(l.burning(12)).toBe(true); expect(l.many).toBe(1); expect(hands.level.mock.calls.filter(([n, , grids]) => n === MOST + 11 && grids)).toHaveLength(1); expect(hands.level.mock.calls.filter(([n]) => n === MOST + 11).at(-1)![1]).toBeGreaterThan(0.9); l.dispose();
});
test('forty windows that can be reached and lit, the thieves and the living apart, a lamp for whoever walks', () => {
  expect(windows.all).toHaveLength(DOORS); expect(new Set(windows.all.map((w) => w.id)).size).toBe(DOORS); for (const w of windows.all) expect(Math.abs(w.at.y - FLOOR)).toBeLessThan(0.2);
  const [camp] = zone.camps, { min, max } = camp!.box, inside = (p: { x: number; z: number }, m = 0): boolean => p.x > min.x - m && p.x < max.x + m && p.z > min.z - m && p.z < max.z + m;
  for (const b of camp!.bands) for (const f of b) { expect(f.own, 'a kind there is').toBeTruthy(); expect(inside(f.at)).toBe(true); for (const g of b) if (g !== f) expect(Math.hypot(f.at.x - g.at.x, f.at.z - g.at.z)).toBeGreaterThan(1.1); }
  const all = [...people.stands.map((p) => p.at), ...people.rounds.flatMap((r) => r.along)]; expect(people.stands.length + people.rounds.length).toBeGreaterThanOrEqual(12); for (const p of all) expect(inside(p, 4), `${p.x} ${p.z}`).toBe(false);
  for (const s of ['stop', 'shop', 'contract', 'view'] as const) expect(inside(card.spots[s]!.at, 6), s).toBe(false); /* (his own, and the lookouts') */ expect(2 + DOWN.length + CARRY.length).toBeLessThanOrEqual(MOST); for (const n of THEIRS) { const [a, x, z] = DOWN[n - 1]!, [px, , pz] = city(a, x, z); expect(inside({ x: px, z: pz })).toBe(true); }
  for (const j of zone.jobs) if (!j.work) expect(zone.camps.filter((c) => j.counts({ den: c.id, rank: 'elite' } as never)), j.id).toHaveLength(1); expect(ACROSS).toHaveLength(7); for (const { at } of ACROSS) expect(at[1]).toBeGreaterThan(FLOOR);
});
test('a window he lit stays lit, is shown again as soon as the street is there, and the last one brings the answer once', () => {
  const kept: string[] = ['door-3'], said: string[] = []; let there = false; const show = (name: string, how: string): boolean => { if (there) said.push(`${name} ${how}`); return there; }, lit = new Lit(windows, kept, show);
  lit.tick(1); expect(said).toEqual([]); there = true; lit.tick(1); lit.tick(1); expect(said).toEqual(['window 3 burning']); const [first] = lit.dark; expect(lit.light(first!)).toBe(true); expect(lit.light(first!)).toBe(false); expect(lit.many).toBe(2);
  for (const w of [...lit.dark]) lit.light(w); expect(kept).toHaveLength(DOORS); lit.tick(1); lit.tick(1); expect(said.filter((s) => s === 'other bank on')).toHaveLength(1); expect(save.read({ lit: { here: ['a', 'a', 3] }, whole: null })).toEqual({ lit: { here: ['a'] }, whole: [] });
});
test('nowhere along the street is its edge open: a railing, a deck with one, or a landing', () => {
  const along = (n: number, x: number): number => n * 9.3 + x, runs = [...RAILS.map(([[n, x], [m, y]]) => [along(n, x), along(m, y)]), ...DECKS.map(({ from: [n, x], to: [m, y] }) => [along(n, x), along(m, y)]), ...WAYS_IN.map(([n, a, b]) => [along(n, a), along(n, b)])].sort((a, b) => a[0]! - b[0]!);
  expect(runs[0]![0]).toBeLessThanOrEqual(along(4, 3)); for (let i = 1; i < runs.length; i++) expect(runs[i]![0]! - runs[i - 1]![1]!, `after ${runs[i - 1]![1]}`).toBeLessThan(0.05); expect(runs.at(-1)![1]).toBeGreaterThanOrEqual(along(13, 2)); expect(floors().filter((q) => q.tone === 'floor').length).toBeGreaterThan(3);
});
test.runIf(ABOVE)('in the street above nobody walks over the edge either, the lookouts keep to the paving, and no gang stands on ground that is quiet', () => {
  const along = (n: number, x: number): number => n * 9.3 + x, open = [[8, -0.95, 1], [12, -0.8, 0.75]] as const, runs = [...UP_RAILS.map(([[n, x], [m, y]]) => [along(n, x), along(m, y)]), ...open.map(([n, a, b]) => [along(n, a), along(n, b)])].sort((a, b) => a[0]! - b[0]!);
  expect(runs[0]![0]).toBeLessThanOrEqual(along(4, 3)); for (let i = 1; i < runs.length; i++) expect(runs[i]![0]! - runs[i - 1]![1]!).toBeLessThan(0.05); expect(runs.at(-1)![1]).toBeGreaterThanOrEqual(along(13, 2));
  const [, breakers, clearers, round] = zone.camps, by = round!.walks!.by, lane = [5, 6].flatMap((n) => Array.from({ length: 21 }, (_, i) => city(n, i * 0.45, 0))).concat([city(7, 0, 0)]);
  for (const { at } of round!.bands.flat()) for (const k of [0, 0.25, 0.5, 0.75, 1]) expect(Math.min(...lane.map((q) => Math.hypot(q[0] - at.x - by.x * k, q[2] - at.z - by.z * k))), String(k)).toBeLessThan(0.95);
  const quiet = quietOf(zone); expect(quiet.map((q) => q.name)).toContain('stop'); for (const q of quiet) for (const c of [breakers!, clearers!, round!]) for (const { at } of c.bands.flat()) for (const k of c.walks ? [0, 0.5, 1] : [0]) expect(Math.hypot(at.x + (c.walks?.by.x ?? 0) * k - q.at.x, at.y - q.at.y, at.z + (c.walks?.by.z ?? 0) * k - q.at.z), c.id + ' by ' + q.name).toBeGreaterThan(q.r + 2);
  for (const id of ['find 4', 'find 5', 'find 6', 'up', 'wash-house'] as const) expect(Math.abs(card.spots[id]!.at.y - FLOOR - UPPER.up), id).toBeLessThan(0.1);
});
test('a lamp that is struck out goes dark for the street too, and burns again once it has been tended', () => {
  const l = new Lights(), hands = { carry: vi.fn(), putDown: vi.fn(), level: vi.fn() }, [, one] = l.lanterns, wide = (): number[] => hands.level.mock.calls.filter(([n, , grids]) => n === 1 && grids).map(([, much]) => much as number);
  one!.stands(-57, 18, 95); const go = (): void => { l.draw(0.02); l.carries(hands); }; go(); expect(wide()).toEqual([]); one!.much = 0; go(); go(); expect(wide()).toEqual([0]); expect(hands.level.mock.calls.filter(([n]) => n === 1).at(-1)![1]).toBe(0);
  one!.much = 1; go(); go(); expect(wide()).toHaveLength(2); expect(wide()[1]).toBeGreaterThan(0.85); expect(hands.putDown).toHaveBeenCalledTimes(1); l.dispose();
});
