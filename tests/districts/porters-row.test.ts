// Porters' Row: the way through is free, nobody is put into something solid, and it costs no more than half a street of the market.
import { expect, test } from 'vitest';
import crews from '../../story/crews.json';
import { card } from '../../src/districts/porters-row/card';
import { byHand } from '../../src/districts/porters-row/dressing';
import { solidsOf } from '../../src/districts/porters-row/shapes';
import { people } from '../../src/districts/porters-row/people';
import { PLAN, TOWERS } from '../../src/districts/porters-row/plan';
import { zone } from '../../src/districts/porters-row/zone';
import { HALF, ROAD, outOf, road, spot } from '../../src/districts/west-market/where';
import { whose } from '../../src/zone/city/district';
import { streetLook } from '../../src/look/street/look';
import { faults } from '../../src/look/street/plan';

const gap = (b: ReturnType<typeof solidsOf>[number], x: number, y: number, z: number): number => { if (y + 1.8 < b.y - b.hy || y > b.y + b.hy) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('the way through is free, 1.8 m to each side', () => { const all = solidsOf(); for (let s = -105.5; s <= -37; s += .5) { const r = road(s); expect(Math.min(...all.map((b) => gap(b, r.x, ROAD, r.z))), `${s} m from the bridge`).toBeGreaterThan(1.8); } });
test('nobody is put into something solid at a named place', () => { const all = solidsOf(); for (const [name, { at }] of Object.entries(card.spots)) expect(Math.min(...all.map((b) => gap(b, at.x, at.y, at.z))), name).toBeGreaterThan(.45); });
test('it costs no more than it may, and nothing of it stands in the sky', () => {
  const { look, lamps } = streetLook(PLAN, byHand), all = [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods].reduce((n, s) => n + (s?.triangles ?? 0), 0), g = look.shapes[PLAN.id]!.build(); g.computeBoundingBox();
  console.log('triangles', all, 'lamps', lamps.length); expect(all).toBeLessThan(550_000); expect(lamps.length).toBeLessThan(200); expect(g.boundingBox!.max.y).toBeLessThan(285);
}, 60_000);
test('everybody has room where they stand and walk', () => {
  const all = solidsOf(), { stands, rounds } = people, clear = (p: { x: number; y: number; z: number }): number => Math.min(...all.map((b) => gap(b, p.x, p.y, p.z)));
  expect(new Set([...stands, ...rounds].map((p) => p.id)).size).toBe(stands.length + rounds.length); expect(stands.filter((p) => clear(p.at) < (p.role === 'sitter' ? .1 : .22)).map((p) => `${p.id} ${clear(p.at).toFixed(2)}`)).toEqual([]);
  for (const [i, a] of stands.entries()) for (const b of stands.slice(i + 1)) expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${a.id} and ${b.id}`).toBeGreaterThan(.7);
  for (const { id, along } of rounds) for (let i = 1; i < along.length; i++) for (let k = 0; k <= 10; k++) { const a = along[i - 1]!, b = along[i]!, t = k / 10; expect(clear({ x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }), `${id} before point ${i}`).toBeGreaterThan(.45); }
});
test('the third camp that has something of Luk\'s stands on the open road, in bands as large as they may be', () => {
  const all = solidsOf(), [camp] = zone.camps; expect(camp!.id).toBe(crews.luk.water); expect(zone.jobs.every((j) => j.work || j.counts({ den: camp!.id } as never))).toBe(true);
  for (const b of camp!.bands) for (const { at } of b) { const { q } = outOf(at.x, at.z); expect(Math.abs(q)).toBeLessThan(HALF); expect(Math.min(...all.map((k) => gap(k, at.x, at.y, at.z)))).toBeGreaterThan(.6); for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1); }
});
test('while the Row is shut, nothing of it reaches the open market: its gang and contract begin only for somebody inside its box', () => {
  for (let s = -35.4; s <= 98; s += 1) for (const q of [-7, 0, 3]) { const [x, y, z] = spot(s, q); expect(whose({ x, y, z }, 'west-market')?.id, `${s} m`).toBe('west-market'); }
});
test('whoever leaves the road to the west comes to a house, the hall or a wall, and never behind them', () => {
  const all = [...solidsOf(), ...TOWERS.map((t) => ({ x: t.x, y: 260, z: t.z, hx: t.hx, hy: 12, hz: t.hz, yaw: t.yaw * Math.PI / 180 }))];
  for (let z = 172.4; z < 250; z += .2) { let x = -228; while (x > -250 && Math.min(...all.map((b) => gap(b, x, ROAD - .1, z))) > .25) x -= .1; expect(x, `z ${z.toFixed(1)}`).toBeGreaterThan(z > 172.7 && z < 185 ? -249.6 : -241.9); }
});
test('its two places to eat are named as the food stalls ask for them, each with who serves behind it', () => {
  for (const id of ['noodles', 'tea']) { const at = card.spots[id]!.at, by = card.spots[`${id}-keeper`]!.at, d = Math.hypot(at.x - by.x, at.z - by.z); expect(d, id).toBeGreaterThan(1.2); expect(d, id).toBeLessThan(3); }
});
