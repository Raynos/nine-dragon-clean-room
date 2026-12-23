import { expect, test } from 'vitest';
import { BAR, FAR, PASS, burns, light, middle } from '../../src/districts/foundry-rolls/bar';
import { card } from '../../src/districts/foundry-rolls/card';
import { people } from '../../src/districts/foundry-rolls/people';
import { shapes, solidsOf } from '../../src/districts/foundry-rolls/shapes';
import { GLOWS, PIECE, SHOPS, TABLE, byTable } from '../../src/districts/foundry-rolls/where';
import { PATROL, zone } from '../../src/districts/foundry-rolls/zone';
import { SHOPS as FIRST, DEEP, FLOOR, outOf, spot } from '../../src/districts/foundry/where';

const own = solidsOf().filter((b) => b.y + b.hy > FLOOR), hit = (p: { x: number; z: number }, by = .25): boolean => own.some((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), x = p.x - b.x, z = p.z - b.z; return Math.abs(x * c - z * s) < b.hx + by && Math.abs(x * s + z * c) < b.hz + by; });
test('nobody stands or walks in what is solid, the patrol on its whole way neither', () => {
  const at = [...people.stands.map((p) => ({ id: p.id, ...p.at })), ...people.rounds.flatMap((r) => r.along.map((p) => ({ id: r.id, ...p }))), ...Object.entries(card.spots).filter(([id]) => /* (that one is on it) */ id !== 'table').map(([id, m]) => ({ id, ...m.at })), ...zone.finds!.hidden.map((h) => ({ id: h.id, ...h.on!.at })), ...zone.camps.flatMap((c) => c.bands.flat().map((f) => ({ id: `${c.id} ${f.own!.id}`, ...f.at })))];
  const { walks, bands } = zone.camps.find((c) => c.id === PATROL)!; for (const f of bands.flat()) for (let k = 0; k <= 1; k += .05) at.push({ id: `patrol ${f.own!.id} at ${k.toFixed(2)}`, x: f.at.x + walks!.by.x * k, y: f.at.y, z: f.at.z + walks!.by.z * k });
  expect(at.filter((p) => hit(p)).map((p) => p.id)).toEqual([]);
  for (const c of zone.camps) for (const f of c.bands.flat()) for (const k of c.walks ? [0, 1] : [0]) { const x = f.at.x + (c.walks?.by.x ?? 0) * k, z = f.at.z + (c.walks?.by.z ?? 0) * k; expect(x > c.box.min.x && x < c.box.max.x && z > c.box.min.z && z < c.box.max.z, `${c.id}: ${f.own!.id} in its box`).toBe(true); }
});
test('the bar goes from end to end and back, waits there, and its light goes with it', () => {
  const one = PASS.runs + PASS.waits; expect(middle(0)).toBeCloseTo(-FAR, 5); expect(middle(PASS.runs)).toBeCloseTo(FAR, 5); expect(middle(one - .01)).toBeCloseTo(FAR, 5); expect(middle(one * 2 - .01)).toBeCloseTo(-FAR, 5); expect(FAR + BAR.half).toBeLessThan(TABLE.half);
  expect(light(GLOWS[0], 0)).toBeGreaterThan(.8); expect(light(GLOWS[5], 0)).toBeLessThan(.01); expect(light(GLOWS[5], PASS.runs)).toBeGreaterThan(.8);
  expect(burns(0, -FAR, TABLE.high, 0)).toBe(true); expect(burns(0, FAR, TABLE.high, 0)).toBe(false); expect(burns(0, -FAR, 0, 0)).toBe(false); expect(burns(0, -FAR, TABLE.high + 1, 0)).toBe(false);
});
test('its lamps are the first of the list, and all of it is light enough for a phone', () => {
  const s = shapes({ phone: false }); GLOWS.forEach((z, i) => { expect(s.lamps[i]!.at[0]).toBeCloseTo(byTable(0, z)[0], 5); });
  const n = Object.values(s.look.shapes).reduce((a, q) => a + q.triangles, 0) + s.look.wet!.triangles; expect(n).toBeGreaterThan(10_000); expect(n).toBeLessThan(200_000); expect(s.lamps.length).toBeLessThan(32);
});
test('the paving bears him everywhere, and there is a way round the stacks from end to end, but none behind the houses', () => {
  const floors = solidsOf().filter((o) => Math.abs(o.y + o.hy - (FLOOR - .03)) < .001), C = .3, R = .3;
  for (let s = PIECE.from; s < PIECE.to; s += .5) for (let q = -8; q <= 8; q += 1) { const [x, , z] = spot(s, q); expect(floors.some((o) => { const c = Math.cos(o.yaw), n = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * n) < o.hx && Math.abs(dx * n + dz * c) < o.hz; }), `${s} ${q}`).toBe(true); }
  const shops = /* (the first piece's last two stand at this one's beginning) */ [...FIRST, ...SHOPS].map((o) => ({ x: o.x, z: o.z, hx: o.wide / 2, hz: DEEP / 2, yaw: o.turn * Math.PI / 180 })), walls = [...own.filter((b) => b.hy > .5), ...shops], shut = (x: number, z: number): boolean => walls.some((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.hx + R && Math.abs(dx * s + dz * c) < b.hz + R; });
  const [x0, , z0] = spot(92, .6), seen = new Set<string>(), queue: [number, number][] = [[0, 0]], out: string[] = []; let far = 0;
  for (let p = queue.pop(); p; p = queue.pop()) { const [i, k] = p, key = `${i} ${k}`; if (seen.has(key)) continue; seen.add(key); const x = x0 + i * C, z = z0 + k * C; if (shut(x, z)) continue; const o = outOf(x, z); if (o.s > PIECE.to - 1 || o.s < PIECE.from + .5) continue; far = Math.max(far, o.s); if (Math.abs(o.q) > 9) { out.push(`${o.s.toFixed(1)} ${o.q.toFixed(1)}`); continue; } queue.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); }
  expect(out).toEqual([]); expect(far).toBeGreaterThan(PIECE.to - 2);
});
