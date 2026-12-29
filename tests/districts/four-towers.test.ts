// The Four Towers: the road and the servants' lane can be walked, the small door too, nobody is put into something solid, and it costs no more than it may.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/four-towers/card';
import { districtAt } from '../../src/zone/open/districts';
import { Ball } from '../../src/districts/four-towers/guests';
import { people } from '../../src/districts/four-towers/people';
import { zone } from '../../src/districts/four-towers/zone';
import { COURT, A, C, D, DICE, DOOR, LANE, LIFT, OUT, ROAD, ROCK, TERRACE, TREE, Y, east, edge, moved, onTerrace } from '../../src/districts/four-towers/plan';
import { railRuns } from '../../src/districts/four-towers/road';
import { TERRACE_RUNS } from '../../src/districts/four-towers/terrace';
import { type Flat, drawn, shapes, solidsOf } from '../../src/districts/four-towers/shapes';

const gap = (b: Flat, x: number, y: number, z: number): number => { if (y + 1.8 < b.y - b.hy || y + .2 > b.y + b.hy) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
const all = solidsOf(), clear = (x: number, y: number, z: number): number => Math.min(...all.map((b) => gap(b, x, y, z)));
test('the road is free from end to end, 1.4 m to each side', () => { for (let z: number = ROAD.from + 2; z < ROAD.to - 1.6; z += .5) { const x = z < -152 && z > -162.5 ? 132.5 : (edge(z) + TREE.out + TREE.half + east(z)) / 2; expect(clear(x, Y, z), `z ${z}`).toBeGreaterThan(1.4); } });
test('the road goes on in the south between its two posts, and the walls round the forecourt are whole but for the gap to the public stair', () => { for (let x = 140; x < 154.6; x += .1) expect(clear(x, Y, ROAD.to + .1), `x ${x.toFixed(1)}`).toBeLessThan(.35); expect(clear(136.6, Y, ROAD.to + .1)).toBeGreaterThan(3); for (let z: number = COURT.z0; z < COURT.z1; z += .1) if (z < COURT.gap[0] || z > COURT.gap[1]) expect(clear(COURT.x1, Y, z), `z ${z.toFixed(1)}`).toBeLessThan(.35); expect(clear(COURT.x1, Y, (COURT.gap[0] + COURT.gap[1]) / 2)).toBeGreaterThan(1); });
test('the third and the fourth tower stand where the city has them', () => { for (const [t, x, z] of [[C, 137.8, -196.5], [C, 160.6, -172.5], [D, 140.8, -235.4], [D, 160.5, -208.9]] as const) { const near = Math.min(...[-1, 1].flatMap((a) => [-1, 1].map((b) => { const p = moved(t, A.x + a * 11.7, A.z + b * 11.7); return Math.hypot(p.x - x, p.z - z); }))); expect(near, `${x} ${z}`).toBeLessThan(.25); } });
test('one gets through the small door, along the lane, and behind the carts to the lift without coming near the three at dice', () => {
  for (let x: number = DOOR.x - 1.5; x < DOOR.x + 1.2; x += .1) expect(clear(x, ROCK, DOOR.z + .06), `x ${x.toFixed(1)}`).toBeGreaterThan(.42);
  for (let x: number = LANE.x0 + 2; x < DICE.carts[0] - 1; x += .25) expect(clear(x, ROCK, -139.2), `x ${x}`).toBeGreaterThan(.8);
  const men = zone.camps.find((c) => c.id.endsWith('.blades'))!.bands.flat(); let near = 9;
  for (let x: number = DICE.carts[0] - 1; x < LIFT.x - 1.6; x += .1) { expect(clear(x, ROCK, DICE.gap), `behind the carts, x ${x.toFixed(1)}`).toBeGreaterThan(.5); near = Math.min(near, ...men.map((m) => Math.hypot(m.at.x - x, m.at.z - DICE.gap))); }
  for (let k = 0; k <= 1; k += .05) near = Math.min(near, ...men.map((m) => Math.hypot(m.at.x - (LIFT.x - 1.6 + 2.5 * k), m.at.z - (DICE.gap + (LIFT.z - DICE.gap) * k))));
  expect(near, 'how near he comes').toBeGreaterThan(DICE.notices + .2);
});
test('nobody falls out of the ballroom: its glass is closed all round but for the door to the bridge, and that is free', () => {
  for (let i = 0; i < 720; i++) { const t = i / 360 * Math.PI, z = A.z + Math.cos(t) * 17.2, x = A.x + Math.sin(t) * 17.2; if (x > A.x && z > OUT.z0 - .1 && z < OUT.z1 + .1) continue; expect(clear(x, A.ball, z), `at ${i / 2} degrees`).toBeLessThan(.3); }
  for (let i = 0; i < 72; i++) for (const r of [5.2, 7.5, 9.6]) { const t = i / 36 * Math.PI; expect(clear(A.x + Math.sin(t) * r, A.ball, A.z + Math.cos(t) * r), `the dancing floor at ${i * 5}, ${r} m`).toBeGreaterThan(1); }
  for (let x = 162; x < 169; x += .1) expect(clear(x, A.ball, A.z), `x ${x.toFixed(1)}`).toBeGreaterThan(1.5);
});
test('they dance for ten minutes, and no couple touches another, a column or a table; and they make room for him', () => {
  const ball = new Ball(), pos = (id: string) => ball.all.find((g) => g.who.id.endsWith(`ball-${id}`))!.pos, mid = (k: number) => ({ x: (pos(`he-${k}`).x + pos(`she-${k}`).x) / 2, z: (pos(`he-${k}`).z + pos(`she-${k}`).z) / 2 }), him = { x: A.x + 7.4, y: A.ball + .03, z: A.z }; let least = 9, wall = 9, to = 9, moved = 0;
  expect(new Set(ball.all.map((g) => g.who.id)).size).toBe(ball.all.length); console.log('guests', ball.all.length, 'on a phone', new Ball(true).all.length);
  for (let t = 0; t < 600; t += 1 / 15) {
    const was = mid(0); ball.now(1 / 15, t > 300 ? him : null); const now = Array.from({ length: 12 }, (_, k) => mid(k)); moved += Math.hypot(now[0]!.x - was.x, now[0]!.z - was.z);
    for (let i = 0; i < 12; i++) { for (let k = i + 1; k < 12; k++) least = Math.min(least, Math.hypot(now[i]!.x - now[k]!.x, now[i]!.z - now[k]!.z)); wall = Math.min(wall, clear(now[i]!.x, A.ball, now[i]!.z)); if (t > 310) to = Math.min(to, Math.hypot(now[i]!.x - him.x, now[i]!.z - him.z)); }
  }
  expect(least, 'couple to couple').toBeGreaterThan(1.1); expect(wall, 'to a table or a chair').toBeGreaterThan(.6); expect(to, 'to him').toBeGreaterThan(.75); expect(moved).toBeGreaterThan(100);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; for (let k = 0; k < 12; k++) expect(Math.hypot(mid(k).x - A.x - Math.cos(a) * 11.2, mid(k).z - A.z - Math.sin(a) * 11.2)).toBeGreaterThan(1.3); }
}, 60_000);
test('all one finds or sits on along the road lies where he may walk', () => {
  const free = (p: { x: number; y: number; z: number }): boolean => card.walk!.some(({ min, max }) => p.x > min.x && p.x < max.x && p.y > min.y && p.y < max.y && p.z > min.z && p.z < max.z), { views, hidden } = zone.finds!;
  for (const f of [...views, ...hidden]) expect(f.on && free(f.on.at), f.id).toBe(true); for (const q of people.stands) expect(free(q.at), q.id).toBe(true); for (const [name, q] of Object.entries(card.spots)) if (!name.endsWith('-keeper')) expect(free(q.at), name).toBe(true);
});
test('nobody is put into something solid at a named place', () => { for (const [name, { at }] of Object.entries(card.spots)) if (!name.endsWith('-keeper')) expect(clear(at.x, at.y, at.z), name).toBeGreaterThan(.45); });
test('nobody who lives or waits here stands in something', () => {
  for (const { id, at, role } of people.stands) if (role !== 'sitter') expect(clear(at.x, at.y, at.z), id).toBeGreaterThan(.2);
  for (const { id, along } of people.rounds) for (let i = 1; i < along.length; i++) for (let t = 0; t <= 1; t += .05) { const a = along[i - 1]!, b = along[i]!; expect(clear(a.x + (b.x - a.x) * t, a.y, a.z + (b.z - a.z) * t), `${id} ${i}`).toBeGreaterThan(.35); }
  for (const c of zone.camps) for (const f of c.bands.flat()) expect(clear(f.at.x, f.at.y, f.at.z), c.id).toBeGreaterThan(.5);
  // the doorman's round, every half metre of it: free of all that stands there, and more than 7 m from the other two gangs, or they would take turns
  const [guards, blades, round] = zone.camps, by = round!.walks!.by; expect(Math.hypot(by.x, by.z)).toBeGreaterThan(12);
  for (const f of round!.bands.flat()) for (let t = 0; t <= 1; t += .02) { const p = { x: f.at.x + by.x * t, y: f.at.y, z: f.at.z + by.z * t }; expect(clear(p.x, p.y, p.z), `his round, z ${p.z.toFixed(1)}`).toBeGreaterThan(.5); for (const c of [guards!, blades!]) for (const q of c.bands.flat()) expect(Math.hypot(p.x - q.at.x, p.z - q.at.z)).toBeGreaterThan(7); }
});
test('the three round-the-clock residents keep four stations, the kitchen staff keep their shifts', () => {
  const days = new Map<string, (typeof people.stands)[number][]>(); for (const q of people.stands) if (q.is) days.set(q.is, [...(days.get(q.is) ?? []), q]);
  const allDay = ['doorman-off', 'lift-attendant', 'night-cleaner'];
  const shifts: Record<string, [number, number][]> = {
    'ping': [[5, 8], [8, 13], [14, 19]],
    'steward-luk': [[6, 9], [11, 15], [18, 22]],
    'sze-wai': [[5, 10], [10, 15], [15, 20]],
  };
  expect([...days.keys()].sort()).toEqual([...allDay, ...Object.keys(shifts)].sort());
  for (const [who, at] of days) {
    const rota = shifts[who];
    expect(at.length, who).toBe(rota?.length ?? 4);
    if (rota) expect(at.map(p => p.hours), who).toEqual(expect.arrayContaining(rota));
    for (let h = 0; h < 24; h += .5) {
      const here = at.filter(({ hours: [a, b] = [0, 24] }) => a < b ? h >= a && h < b : h >= a || h < b);
      const onDuty = !rota || rota.some(([a, b]) => h >= a && h < b);
      expect(here.length, `${who} at ${h}`).toBe(onDuty ? 1 : 0);
    }
  }
});
test('it costs no more than it may', () => {
  const { b, wet } = drawn(), each = { walls: b.walls, wet, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods }, sum = Object.values(each).reduce((n, s) => n + s.triangles, 0);
  console.log(Object.entries(each).map(([k, s]) => `${k} ${s.triangles}`).join(', '), 'lamps', b.walls.lamps.length);
  expect(sum).toBeLessThan(320_000); expect(b.walls.lamps.length).toBeLessThan(60);
  const made = shapes({ phone: false }); expect(made.lamps.length).toBe(b.walls.lamps.length); console.log('lens boxes', made.look.lens?.length);
}, 60_000);
test('in the ballroom the map reads The Four Towers up to its eastern door, though Kite Roofs lies round it, and on the street under it Kite Roofs', () => {
  for (let x: number = A.x - 12; x <= OUT.x; x += .5) expect(districtAt({ x, y: A.ball + .1, z: A.z }, null)?.id, `x ${x}`).toBe('four-towers');
  expect(districtAt({ x: 183, y: 395.2, z: A.z }, null)?.id).toBe('kite-roofs');
});
test('from the stair of Station Road one gets over the terrace and its threshold onto the road, and nowhere over an edge', () => {
  for (let a = -.9; a < 9.6; a += .1) { const [x, z] = onTerrace(a, a < 3.2 ? 1.34 - Math.max(0, a - 1.5) * .7 : 0); expect(clear(x, a > 7.2 ? Y : ROCK, z), `${a.toFixed(1)} m along`).toBeGreaterThan(.45); }
  // (something to stand on in the gap between terrace and road)
  for (let a = 7.25; a < 8.55; a += .1) { const [x, z] = onTerrace(a, 0); expect(all.some((b) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.abs(dx * c - dz * s) <= b.hx && Math.abs(dx * s + dz * c) <= b.hz && Math.abs(b.y + b.hy - Y) < .03; }), `the threshold ${a.toFixed(2)} m along`).toBe(true); }
  // round the rest of it something hip high
  const { side, end, gate, south } = TERRACE; for (const [a0, b0, a1, b1] of [[0, side, end, side], [end, side, end, gate + .3], [south[0], south[1], south[0], -side], [south[0], -side, end, -side], [end, -side, end, -gate - .3], [end + .3, gate, 8.3, gate], [end + .3, -gate, 8.3, -gate]] as const) for (let k = 0; k <= 1; k += .05) { const [x, z] = onTerrace(a0 + (a1 - a0) * k, b0 + (b1 - b0) * k); expect(clear(x, ROCK, z), `railing at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(.1); }
});
test('every railing over the drop is one that tools/zone/rails.mjs leaps at', () => { const rails = [...railRuns().filter((r) => !r.hedge), ...TERRACE_RUNS]; expect(rails.length).toBeGreaterThan(15); for (const r of rails) { const b = all.find((q) => Math.abs(q.y - r.at[1] - .56) < .01 && Math.abs(q.hx - r.long / 2) < .01)!; expect(b.hz).toBeLessThanOrEqual(.16); expect(b.hy).toBeLessThan(.8); } });
