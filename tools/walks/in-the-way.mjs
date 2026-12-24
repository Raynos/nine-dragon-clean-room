// What stands in the way in the finished page: the ways of the missions, and those from gate to gate and to the stops of every district (in-the-way.json, laid by tests/zone/in-the-way.test.ts over the felt floors
// of 23 December 2026), felt with rays in the running game, where also the stories, the events and the districts' own looks have put their things down. He is set down along each way, and three rays go ahead of him
// at the height of his knees and of his chest. It names what they meet, by place; who put it there has to be looked up.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const WAYS = JSON.parse(readFileSync(join(import.meta.dirname, 'in-the-way.json'), 'utf8')), /** m: how far round him the page has its things for sure */ ROUND = 35, MISSION = /^m\d+/;
export const save = 'after-mission-6', as = { level: 20, coins: 100 }, url = '?city=city&stories=all';
/** (in the page) the pieces that lie round him: what the rays meet */
const FEELS = ({ pieces }) => {
  const { fight } = window.one.game, phys = fight.phys ?? fight.place.phys, hits = []; phys.refreshQueries?.();
  for (const [of, a, b] of pieces) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), f = Math.hypot(dx, dz) || 1; if (l < 0.2) continue;
    for (const up of [0.6, 1.2]) for (const s of [0, -0.22, 0.22]) { const x = a[0] - (dz / f) * s, z = a[2] + (dx / f) * s, h = phys.cast(x, a[1] + up, z, dx / l, dy / l, dz / l, l); if (h && h.t < l - 0.05 && h.ny < 0.7) { const e = h.collider.halfExtents?.(); hits.push([of, x + (dx / l) * h.t, a[1] + (dy / l) * h.t, z + (dz / l) * h.t, up, e ? [e.x, e.y, e.z].map((v) => (2 * v).toFixed(2)).join(' x ') : 'no box']); } } }
  return hits;
};
const feels = (what, ways, secs) => [what, secs, async (w) => {
  // (in pieces of a few metres; he is set down by the first one nobody has felt, and all round him are felt with it)
  let left = ways.flatMap(({ of, at }) => at.slice(1).flatMap((b, i) => { const a = at[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 4)), on = (k) => a.map((v, j) => v + ((b[j] - v) * k) / n); return Array.from({ length: n }, (_, k) => [of, on(k), on(k + 1)]); })); const all = left.length, met = new Map(); let stood = 0;
  while (left.length && w.left() > 15) {
    const [, at] = left[0]; await w.put([at[0], at[1] + 0.1, at[2]], 0, 4000); stood++; const near = (p) => Math.hypot(p[1][0] - at[0], p[1][1] - at[1], p[1][2] - at[2]) < ROUND, pieces = left.filter(near); left = left.filter((p) => !near(p));
    for (const [of, x, y, z, up, size] of await w.p.evaluate(FEELS, { pieces })) { const id = [x, y, z].map((v) => Math.round(v)).join(', '), m = met.get(id) ?? { of: new Set(), n: 0, at: [x, y, z].map((v) => v.toFixed(1)).join(', '), up: new Set(), size }; m.of.add(of); m.n++; m.up.add(up); met.set(id, m); }
  }
  w.say(`   ${all - left.length} of ${all} pieces felt, from ${stood} places`); for (const m of [...met.values()].sort((a, b) => b.n - a.n)) w.say(`   MET at ${m.at}: ${m.n} rays, ${[...m.up].join(' and ')} m up, ${m.size} m, on ${[...m.of].slice(0, 2).join('; ')}${m.of.size > 2 ? ` and ${m.of.size - 2} more` : ''}`);
  w.check(`${what}: all felt, and nothing stands in the way`, !left.length && !met.size, `${met.size} places, ${left.length} pieces not felt`);
}];
const rest = WAYS.filter((w) => !MISSION.test(w.of)), PARTS = 4;
export default [['the page', 200, async (w) => { await w.open(); }], feels('missions 8 to 20', WAYS.filter((w) => MISSION.test(w.of) && +w.of.match(/\d+/)[0] > 7), 500), feels('missions 1 to 7', WAYS.filter((w) => MISSION.test(w.of) && +w.of.match(/\d+/)[0] < 8), 200),
  ...Array.from({ length: PARTS }, (_, i) => feels(`districts ${i + 1}`, rest.slice(Math.floor((i * rest.length) / PARTS), Math.floor(((i + 1) * rest.length) / PARTS)), 600))];
