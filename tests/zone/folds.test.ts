// The Hanging Village's folded stairs, up to Engine Row and down again: the arrow shows their own points, and never the flight over him or under him.
import { expect, it } from 'vitest';
import { FLIGHTS as CLIMB } from '../../src/districts/cloud-gardens/climb';
import { FOLDS } from '../../src/districts/hanging-village/folds';
import { SECOND as HOMES, slotRails, STAIR, terraceRails } from '../../src/districts/hanging-village/second';
import { galleryRail } from '../../src/districts/hanging-village/houses';
import { UPPER, upperSolids } from '../../src/districts/hanging-village/upper';
import { flightRails, landingRails } from '../../src/districts/hanging-village/way';
import { FLIGHTS, HOUSES, LANDINGS, TURNS } from '../../src/districts/hanging-village/where';
import { RUNS, solids as narrow } from '../../src/districts/last-stair/plan';
import { CLIFF as LAST } from '../../src/districts/kite-roofs/stair';
import { Mmo } from '../../src/mmo/state';
import { Wide, WIDE } from '../../src/ways/wide';
import { shuts } from '../../src/zone/city/edge';
import { CLIFF, FOLDS as ALL, folded, GARDENERS, next, on, onFold } from '../../src/zone/folds';
import part from '../../src/zone/open/road';
import { all, gap, nav, spot, ways } from './follows';

type V3 = { x: number; y: number; z: number };
const SECOND = FOLDS[1]!;
// (as in the game, where the floors learn of every rail when the district is dressed: src/zone/city/open.ts)
for (const q of [...landingRails({ landings: LANDINGS }), ...landingRails(STAIR), ...flightRails({ flights: FLIGHTS, turns: TURNS }), ...flightRails(STAIR), ...[...HOUSES, ...HOMES].map(galleryRail), ...terraceRails(), ...slotRails(), ...upperSolids(), ...narrow(true)]) if (!q.edge && q.tone !== 'floor') { const { min, max, on: is, core } = shuts(q); if (max.y > min.y) for (const n of [all, nav]) n.close(min, max, '', is, core); }
it('its points lie before the flights as they are built', () => {
  const flights = [...FLIGHTS.map(({ x, y }, k) => ({ x, y, foot: k % 2 ? TURNS.north : TURNS.south })), ...STAIR.flights.map(({ x, y }, k) => ({ x, y, foot: k % 2 ? STAIR.turns.north : STAIR.turns.south })), ...UPPER.map(({ x, y, from }) => ({ x, y, foot: from })), ...RUNS.map(([x, y, z]) => ({ x, y, foot: z }))]; expect(flights.length).toBe(9 + 9 + 3 + 12);
  const missing = flights.filter((f) => !FOLDS.some((all) => all.some((p) => Math.abs(p.x - f.x) < 0.06 && Math.abs(p.y - f.y) < 0.25 && Math.abs(Math.abs(p.z - f.foot) - 0.5) < 0.15))); expect(missing).toEqual([]);
  expect(CLIMB.length * 2).toBe(GARDENERS.length); for (const [k, { x, from, y0, y1 }] of CLIMB.entries()) { const [a, b] = [GARDENERS[k * 2]!, GARDENERS[k * 2 + 1]!]; expect([a.x, b.x]).toEqual([x, x]); expect(a.y).toBeCloseTo(y0, 2); expect(b.y).toBeCloseTo(y1, 2); expect(Math.abs(a.z - from)).toBeCloseTo(0.5, 2); }
  for (const [k, { x, first, last }] of LAST.entries()) { const [q, r] = [CLIFF[k * 2]!, CLIFF[k * 2 + 1]!]; expect([q.x, r.x]).toEqual([x, x]); expect(Math.abs(q.y - first[0])).toBeLessThan(0.25); expect(Math.abs(r.y - last[0])).toBeLessThan(0.25); for (const [p, z] of [[q, first[1]], [r, last[1]]] as const) expect(Math.abs(Math.abs(p.z - z) - 0.7)).toBeLessThan(0.2); }
  for (const f of ALL) for (const [i, p] of f.entries()) if (i) expect(p.y, JSON.stringify(p)).toBeGreaterThan(f[i - 1]!.y - 0.25);
});
it('where he stands on it is told from the flight over him and the one under him', () => {
  for (let i = 1; i < SECOND.length; i++) { const a = SECOND[i - 1]!, b = SECOND[i]!, p = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }, it = onFold(p)!; expect(it.fold).toBe(SECOND); expect(it.off).toBeLessThan(0.01); expect(gap(next(it, true)!, b)).toBeLessThan(1.01); expect(gap(next(it, false)!, a)).toBeLessThan(1.01); }
  expect(onFold({ x: -160, y: 350, z: -150 })).toBeNull(); expect(onFold({ x: -174, y: 300, z: -157 })).toBeNull();
});
it('a way over the floors that leads up it is led by its points, both ways, and one that only crosses a landing is left as it is', () => {
  const lies = (path: readonly V3[]): boolean => path.every((p) => 'fold' in p || on(SECOND, p).off > 1.3 || path.indexOf(p) === 0 || path.at(-1) === p), low = SECOND[4]!, high = SECOND[15]!, over = [{ ...low, x: low.x - 9 }, { ...low, x: low.x + 0.3 }, { x: -175, y: 341, z: -159 }, { ...high, z: high.z + 0.2 }, { ...high, x: high.x - 6 }];
  const up = folded(over), down = folded([...over].reverse()); expect(up.filter((p) => p.fold).length).toBeGreaterThan(8); expect(down.filter((p) => p.fold).map((p) => p.y)).toEqual(up.filter((p) => p.fold).map((p) => p.y).reverse()); expect(lies(up.slice(2, -2))).toBe(true); const by = [{ ...low, x: low.x - 9 }, low, { ...low, x: low.x - 1 }]; expect(folded(by)).toEqual(by);
});
/** He runs straight at the point, 6 m/s, and slides along nothing: off the stair's own line by more than its breadth he is at a rope, and there he stays. How long he took, and what he was shown */
async function goes(from: V3, goal: V3, till: (p: V3) => boolean, secs: number): Promise<{ t: number; at: V3; turns: string[] }> {
  for (const id of ways.ids) all.gates(id, ways.gates(id)); for (const id of nav.loaded) nav.drop(id); const hero = { pos: { ...from }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'm15', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => true } } } as never))!, shown: V3[] = []; let t = 0;
  for (; t < secs && !till(hero.pos); t += 1 / 60) {
    round.tick(hero.pos); run.tick!(1 / 60); const at = mmo.roads[0]?.at; if (!at) continue; if (!shown.length || gap(shown.at(-1)!, at) > 0.3) shown.push({ ...at }); const d = gap(hero.pos, at); if (d < 0.05) continue; const k = Math.min(1, 0.1 / d), to = { x: hero.pos.x + (at.x - hero.pos.x) * k, y: hero.pos.y + (at.y - hero.pos.y) * k, z: hero.pos.z + (at.z - hero.pos.z) * k }, was = onFold(hero.pos, 0.9), is = onFold(to, 0.9);
    /* (he stands on its treads, and not on the straight line to the point) */ const tread = (o: NonNullable<typeof is>): V3 => { let l = o.s, i = 1; while (i < o.fold.length - 1 && l > gap(o.fold[i - 1]!, o.fold[i]!)) l -= gap(o.fold[i - 1]!, o.fold[i++]!); const a = o.fold[i - 1]!, b = o.fold[i]!, k = Math.min(1, l / (gap(a, b) || 1)); return { ...to, y: a.y + (b.y - a.y) * k }; };
    if (is) hero.pos = tread(is); else { /* (off it, on to a gallery or the ground) */ const f = all.nearest(to, was ? 0.6 : 0.9); if (f && Math.abs(f.y - hero.pos.y) < 0.5) hero.pos = { ...to, y: f.y }; }
  }
  return { t, at: hero.pos, turns: shown.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`) };
}
const DOWN = spot('four-towers', 'stop'), UP = spot('engine-row', 'stop'), HEAD = SECOND.at(-1)!;
it.each(SECOND.map((p, i) => [i, p] as const).filter(([i]) => i % 6 === 0 && i < SECOND.length - 1))('from its point %i he comes up it to the shelf behind the arrow', async (_, from) => { const r = await goes(from, UP, (p) => p.y > HEAD.y - 0.3, 70); expect(r.at.y, JSON.stringify(r)).toBeGreaterThan(HEAD.y - 0.4); }, 90_000);
it.each(SECOND.map((p, i) => [i, p] as const).filter(([i]) => i % 6 === 5 || i === SECOND.length - 1))('from its point %i he comes down it', async (_, from) => { const r = await goes(from, DOWN, (p) => p.y < 337, 70); expect(r.at.y, JSON.stringify(r)).toBeLessThan(338.5); }, 90_000);
it('at the gallery where the Golden Carp begins it doesn\'t change its mind', async () => { for (const from of [{ x: -172, y: 362.55, z: -156 }, { x: -171.9, y: 362.55, z: -156.5 }, { x: -174, y: 362.55, z: -155.6 }]) { const r = await goes(from, DOWN, (p) => p.y < 358, 25); expect(r.at.y, JSON.stringify(r)).toBeLessThan(359); expect(new Set(r.turns).size, JSON.stringify(r)).toBe(r.turns.length); } }, 90_000);
it('from the yards under it, where a fall ends, to the foot of its lowest flight and up, never to the flight overhead', async () => {
  for (const from of [{ x: -173.6, y: 325, z: -162.6 }, { x: -174.5, y: 325, z: -160 }, { x: -171.2, y: 325, z: -156.6 }]) {
    const r = await goes(from, DOWN, (p) => p.y > 332, 40), foot = SECOND[0]!; expect(r.at.y, JSON.stringify(r)).toBeGreaterThan(331.9); const to = r.turns.findIndex((t) => gap(foot, { x: Number(t.split(' ')[0]), y: Number(t.split(' ')[1]), z: Number(t.split(' ')[2]) }) < 1), over = r.turns.findIndex((t) => Number(t.split(' ')[1]) > 326); expect(to, JSON.stringify(r)).toBeGreaterThanOrEqual(0); expect(over < 0 || over > to, JSON.stringify(r)).toBe(true);
  }
}, 90_000);
it('whoever stands on a landing is shown the next flight, and not the spot under his feet now and then', async () => {
  const from = { x: -180.01, y: 396.93, z: -170.63 }, hero = { pos: { ...from }, grounded: true }, mmo = new Mmo(); for (const id of ways.ids) all.gates(id, ways.gates(id)); for (const id of nav.loaded) nav.drop(id); mmo.log('test', [{ id: 'm15', name: 'Q', kind: 'main', state: 'running', lines: [], at: UP }]); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos));
  const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => true } } } as never))!, shown = new Set<string>(); for (let t = 0; t < 20; t += 1 / 60) { round.tick(hero.pos); run.tick!(1 / 60); const at = mmo.roads[0]?.at; if (at && t > 3) shown.add(`${at.x.toFixed(2)} ${at.y.toFixed(2)} ${at.z.toFixed(2)}`); }
  expect([...shown]).toEqual(['-179.77 400.06 -164.92']);
}, 60_000);
it('whoever runs past the foot of the next flight is shown the foot again, till he is on its line, and never the flight he came up by', async () => {
  const [head, foot, top] = [SECOND[9]!, SECOND[10]!, SECOND[11]!], hero = { pos: { ...head }, grounded: true }, mmo = new Mmo(); for (const id of ways.ids) all.gates(id, ways.gates(id)); for (const id of nav.loaded) nav.drop(id); mmo.log('test', [{ id: 'm15', name: 'Q', kind: 'main', state: 'running', lines: [], at: { x: -175.6, y: 362.55, z: -154.2 } }]); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos));
  const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => true } } } as never))!, shows = (p: V3, secs = 0.5): V3 => { hero.pos = { ...p }; for (let t = 0; t < secs; t += 1 / 60) { round.tick(hero.pos); run.tick!(1 / 60); } return mmo.roads[0]!.at; };
  shows(head, 3); /* (mission 15 on 25 December 2026: at the one end the arrow pointed down the way he had come, at the other back to the first, for 150 s) */
  for (let k = 0; k < 3; k++) { expect(gap(shows(foot), top)).toBeLessThan(0.6); for (const x of [foot.x - 0.9, foot.x + 0.9, foot.x + 1.5]) expect(gap(shows({ ...foot, x }), foot), `${k} ${x}`).toBeLessThan(0.6); }
}, 60_000);
it.each([['the yard stair', 2], ['the gardeners\' stair', 3]] as const)('and %s, up and down', async (_, k) => {
  const f = ALL[k]!, foot = f[0]!, head = f.at(-1)!, middle = f[f.length >> 1]!, far = (p: V3): V3 => { const q = all.nearest(p, 3); if (!q) throw new Error(`no floor at ${JSON.stringify(p)}`); return q; }; const up = await goes(middle, far(head), (p) => p.y > head.y - 1, 40), down = await goes(middle, far(foot), (p) => p.y < foot.y + 1, 40); expect(up.at.y, JSON.stringify(up)).toBeGreaterThan(head.y - 1.1); expect(down.at.y, JSON.stringify(down)).toBeLessThan(foot.y + 1.1);
}, 90_000);
