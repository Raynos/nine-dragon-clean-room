// The Tea Terraces: he runs down them from the last lawn to the open place and up again, on every stair, into every room; nobody stands in a thing or in the air; both irons of the drying tower take him up.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { lastSolids } from '../../src/districts/cloud-gardens/last';
import { card } from '../../src/districts/tea-terraces/card';
import { hooks } from '../../src/districts/tea-terraces/hooks';
import { people } from '../../src/districts/tea-terraces/people';
import { FLIGHTS, FLOOR, LANDING, MID, R, ROOMS, RUN, at, deck, door, flight, link, on, type Deck } from '../../src/districts/tea-terraces/plan';
import { ground, shapes } from '../../src/districts/tea-terraces/shapes';
import { STANDS } from '../../src/districts/tea-terraces/stands';
import { zone } from '../../src/districts/tea-terraces/zone';
import { quietOf } from '../../src/zone/grounds';
import { anchorOf } from '../../src/zone/hooks';
import { Hands } from '../move/hands';

const all = ground(), place = async ([x, y, z]: readonly [number, number, number]): Promise<Hands> => new Hands(new Place(await Physics.create(), { solids: [...all, ...lastSolids()], anchors: [], updrafts: [], labels: [], spawn: { x, y: y + .1, z } }), { x, y: y + .1, z });
type XZ = readonly [number, number];
const xz = (d: Deck, x: number, z: number): XZ => { const [a, , b] = on(d, x, z); return [a, b]; }, round = (k: number, from: number, to: number, z = 2.4): XZ[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => xz(at(from + (to - from) * i / n, R[k]!, 0), 0, z)); };
/** runs there with the stick; how far off the last place he ends (m), 9 more if one before it was missed */
function runs(h: Hands, to: readonly XZ[], secs = 9): number { let d = 9, missed = 0; for (const [x, z] of to) { h.run(secs, () => { const p = h.hero.pos; d = Math.hypot(x - p.x, z - p.z); const k = Math.max(d, .01); h.stick((x - p.x) / k, (z - p.z) / k); return d < .35; }); if (d > .5 && !missed) { missed = 9; const p = h.hero.pos; console.log(`stuck before ${x.toFixed(1)}, ${z.toFixed(1)} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); } } h.stick(0, 0); return d + missed; }
/** a stair from its foot to its head and off it, at the angle where one steps on to the terrace above */
const up = (i: number): XZ[] => { const f = FLIGHTS[i]!, d = flight(f); return [xz(d, -f.up * (RUN + .9), 1.3), xz(d, f.up * (RUN + LANDING / 2), 1.3), xz(d, f.up * (RUN + LANDING / 2), -2.8)]; };
const angle = (i: number, end: number): number => { const f = FLIGHTS[i]!; return f.t - f.up * end * Math.atan2(RUN + LANDING / 2, R[f.k]!) * 180 / Math.PI; };
const DOWN: XZ[] = [xz(link, 3.2, .5), xz(link, 1, 4), xz(link, -5.5, 5), xz(link, -9.6, 7.4), ...round(0, -30, angle(0, 1)), ...up(0).reverse(), ...round(1, angle(0, -1.1), angle(1, 1)), ...up(1).reverse(), ...round(2, angle(1, -1.2), angle(2, 1)), ...up(2).reverse(), ...round(3, angle(2, -1.2), angle(3, 1)), ...up(3).reverse(), [MID.x - 5, MID.z + 4]];
it('from the lawn over all four stairs to the open place, and back up', async () => {
  const h = await place(on(link, 3.2, .5)); expect(runs(h, DOWN)).toBeLessThan(.5); expect(h.hero.pos.y).toBeCloseTo(FLOOR[4], 1); expect(runs(h, [...DOWN].reverse())).toBeLessThan(.5); expect(h.hero.pos.y).toBeCloseTo(FLOOR[0], 1);
}, 60_000);
it.runIf(STANDS)('through the end of the last lawn', async () => { const h = await place(on(link, 3.2, -4)); expect(runs(h, [xz(link, 3.2, 3)])).toBeLessThan(.5); });
it('into every room, and behind its counter', async () => {
  for (const q of ROOMS) { const d = door(q), h = await place(on(d, 0, 1.2)); expect(runs(h, [xz(d, -1.2, -.8), xz(d, -1.25, -2.7), xz(d, .3, -2.75)], 5), `${q.k} ${q.n}`).toBeLessThan(.5); }
}, 60_000);
it('nobody stands in a thing or in the air', () => {
  const inside = (q: (typeof all)[number], x: number, y: number, z: number, more: number): boolean => { const a = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = x - q.x, dz = z - q.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < q.hx + more && Math.abs(v) < q.hz + more && Math.abs(y - q.y) < q.hy + .8; }, flat = all.filter((q) => !q.rot || Math.abs(q.rot.x) + Math.abs(q.rot.z) < 1e-6), bad: string[] = [];
  for (const p of [...people.stands.map((s) => ({ id: s.id, ...s.at })), ...people.rounds!.flatMap((r) => r.along.map((q) => ({ id: r.id, ...q }))), ...zone.camps.flatMap((c) => c.bands.flat().map((f) => ({ id: c.id, ...f.at }))), ...Object.entries(card.spots).map(([id, s]) => ({ id: `spot ${id}`, ...s.at }))]) {
    if (flat.some((q) => q.tone !== 'floor' && inside(q, p.x, p.y + .95, p.z, .12))) bad.push(`${p.id} in a thing`); if (!flat.some((q) => Math.abs(q.y + q.hy - p.y) < .12 && inside(q, p.x, q.y, p.z, 0))) bad.push(`${p.id} in the air ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`);
  }
  expect(bad).toEqual([]);
});
it('his line sets him down on the tower where nothing stands, and the teahouse keeps no gang quiet', () => {
  // (a viewpoint brings a telescope, solid, beside it: with one there the game takes the iron away and says nothing)
  for (const h of hooks) { const { land } = anchorOf(h, card.id); for (const n of ['nest', 'find 2']) { const { at } = card.spots[n]!; if (Math.abs(at.y - land.y) < 1) expect(Math.hypot(at.x - land.x, at.z - land.z), `${h.id}, ${n}`).toBeGreaterThan(1.5); } }
  for (const c of zone.camps) for (const m of c.bands.flat()) for (const q of quietOf(zone)) expect(Math.hypot(q.at.x - m.at.x, q.at.y - m.at.y, q.at.z - m.at.z), `${c.id}, ${q.name}`).toBeGreaterThan(q.r);
});
it('all of it stays in its ground, and is not too heavy', () => {
  const made = shapes({ phone: false } as never) as unknown as { look: Record<string, unknown> & { shapes: Record<string, { triangles: number }> } }, many = Object.entries({ ...made.look, ...made.look.shapes }).flatMap(([k, v]) => (v && typeof v === 'object' && 'triangles' in v ? [[k, (v as { triangles: number }).triangles] as const] : [])); console.log(many.map(([k, n]) => `${k} ${n}`).join(', ')); expect(many.reduce((n, [, v]) => n + v, 0)).toBeLessThan(700_000);
  for (const q of all) { expect(q.x - Math.min(q.hx, q.hz), `${q.x} ${q.z}`).toBeGreaterThan(204.5); expect(q.x, `${q.x} ${q.z}`).toBeLessThan(250); expect(q.z).toBeLessThan(30); }
}, 60_000);
void deck;
