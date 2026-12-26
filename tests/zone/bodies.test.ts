// The bodies that a tool gave to what is only drawn (src/zone/city/bodies.ts; tests/zone/bounds.test.ts makes them, BAKE=1): each file is a district's, each row a thing with a size, and none stands
// where somebody is put: a spot, a travel stop, the two sides of a way.
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Row } from '../../src/zone/city/bodies';
import { bodyOf } from '../../src/zone/city/bodies';
import { CARDS, settle } from '../../src/zone/city/district';
import { shuts } from '../../src/zone/city/edge';
import { NOBODYS } from '../../src/zone/city/side-rails';
import { beside } from '../../tools/zone/find-bodies';
import { all as floors } from './follows';

const FILES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { eager: true, import: 'default' });
test.each(Object.entries(FILES).filter(([f]) => f.includes(`/${now.city}/`)))('%s', (file, rows) => {
  const nobodys = file.endsWith(`/${NOBODYS}.json`), card = CARDS.find((c) => file.endsWith(`/${c.id}.json`)); expect(card || nobodys, 'whose is it?').toBeTruthy();
  for (const r of rows) { expect(r.slice(0, 7).every(Number.isFinite) && r[3] + r[4] + r[5] > .1 && Math.min(r[3], r[4], r[5]) >= 0, String(r)).toBe(true); if (r[7]) expect(r[7].length % 3, 'corners').toBe(0); }
  for (const [name, { at }] of (nobodys ? CARDS : [card!]).flatMap((c) => Object.entries(c.spots))) expect(Math.min(...rows.map((r) => beside(r, at))), name).toBeGreaterThan(.25);
});

/** Where a story puts somebody, or sends him: whatever of its files says x, y and z and is no box */
const TOLD = import.meta.glob<Record<string, unknown>>(['../../src/one/stories/*/*.ts', '../../src/one/m*/{where,marks,places,sites}.ts']);
function placesIn(what: unknown, name: string, seen = new Set<unknown>()): { name: string; x: number; y: number; z: number }[] {
  if (!what || typeof what !== 'object' || seen.has(what) || seen.size > 4000 || ArrayBuffer.isView(what)) return []; seen.add(what); const q = what as Record<string, unknown>;
  if (typeof q.x === 'number' && typeof q.y === 'number' && typeof q.z === 'number') return 'hx' in q || 'half' in q ? [] : [{ name, x: q.x, y: q.y, z: q.z }]; return Object.entries(q).flatMap(([k, v]) => (/* (the corners of a way hang over his head) */ k === 'ways' ? [] : placesIn(v, `${name} ${k}`, seen)));
}
test('no such body stands where a story of the city puts somebody', async () => {
  const all = Object.entries(FILES).filter(([f]) => f.includes(`/${now.city}/`)).flatMap(([f, rows]) => rows.map((r) => ({ of: f.split('/').at(-1)!, r }))), bad: string[] = [];
  for (const [f, get] of Object.entries(TOLD)) for (const p of placesIn({ ...await get() }, f.split('/').slice(-2).join('/'))) for (const { of, r } of all) if (Math.abs(r[0] - p.x) < 40 && beside(r, p) < .12) bad.push(`${p.name} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}: ${of} ${r.slice(0, 7).join(' ')}`);
  expect(bad).toEqual([]);
}, 180_000);

// (23 December 2026: a wall that lay aslant shut the terrace of Red Door before it, and two walks by keys had to find it)
test.each(Object.entries(FILES).filter(([f, rows]) => f.includes(`/${now.city}/`) && !f.endsWith(`/${NOBODYS}.json`) && rows.length))('no way between two places of a district is shut by its bodies: %s', (file, rows) => {
  const card = CARDS.find((c) => file.endsWith(`/${c.id}.json`))!, places: { name: string; at: { x: number; y: number; z: number } }[] = []; for (const over of [false, true]) { settle(() => over); places.push(...Object.entries(card.spots).map(([name, { at }]) => ({ name, at })), ...(card.ways ?? []).map((w) => ({ name: `gate to ${w.to}`, at: { x: w.at.x - Math.sin(w.facing), y: w.at.y, z: w.at.z - Math.cos(w.facing) } }))); } settle(() => false);
  const starts = places.map((p) => ({ ...p, f: floors.nearestId(p.at, 1.5) })).filter((p) => p.f >= 0);
  /** the first of these places from which one comes to each */ const from = (): string[] => { const of = new Map<number, string>(); return starts.map(({ name, f }) => { if (!of.has(f)) { const todo = [f]; of.set(f, name); while (todo.length) for (const g of floors.beside(todo.pop()!)) if (g >= 0 && !of.has(g)) { of.set(g, name); todo.push(g); } } return of.get(f)!; }); };
  const was = from(); for (const r of rows) { const { min, max, on } = shuts(bodyOf(r)); floors.close(min, max, 'bodies', on); } const is = from(); floors.open('bodies');
  expect(starts.flatMap(({ name }, i) => (is[i] === was[i] ? [] : [`${name}: no more from ${was[i]}`]))).toEqual([]);
}, 60_000);

// (the railing round the main tower's ring at 120 m: the stairs up and down from its inner edge are the only ways over it. Their landings, in degrees from the tower's middle)
const LANDINGS = [-158.2, -10.6, 21.8, 169.4];
test('the four stairs at the inner edge of the ring at 120 m stay open beside its railing', () => {
  const at = (deg: number, r: number): { x: number; y: number; z: number } => ({ x: 2 + Math.sin(deg * Math.PI / 180) * r, y: 120, z: 4 + Math.cos(deg * Math.PI / 180) * r }), rows = FILES[`../../src/zone/city/bodies/${now.city}/${NOBODYS}.json`] ?? []; expect(rows.length).toBeGreaterThan(0);
  const goes = (deg: number): boolean => { const to = at(deg, 31.7), way = floors.path(at(deg, 36), to, 4000, true), end = way?.at(-1); return !!end && Math.hypot(end.x - to.x, end.z - to.z) < 1; }, was = LANDINGS.map(goes);
  for (const r of rows) { const { min, max, on } = shuts(bodyOf(r)); floors.close(min, max, 'ring', on); } const is = LANDINGS.map(goes); floors.open('ring'); expect(is).toEqual(was); expect(was).toContain(true);
});
