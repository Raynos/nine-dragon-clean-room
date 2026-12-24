// The Golden Carp: every place in it can be reached on foot from its gate, its order of the kitchen can always be stepped out of, and the house swings for a while and no longer.
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { card } from '../../src/districts/golden-carp/card';
import { ORDERS, Orders, TIMES, touches, type Order } from '../../src/districts/golden-carp/orders';
import { shapes, solids } from '../../src/districts/golden-carp/shapes';
import { cable, inHouse, leans, parts, SWAY, swinging, swings } from '../../src/districts/golden-carp/sway';
import { KITCHEN, NET } from '../../src/districts/golden-carp/where';
import { zone } from '../../src/districts/golden-carp/zone';

test('from the gate he gets to every place in it by steps no higher than his knee', () => {
  const P = .25, G = .3, all = solids().map((s) => [s.x - s.hx, s.x + s.hx, s.y - s.hy, s.y + s.hy, s.z - s.hz, s.z + s.hz] as const), cols = new Map<string, { y: number; seen: boolean }[]>();
  const at = (i: number, k: number): { y: number; seen: boolean }[] => { const id = `${i},${k}`, had = cols.get(id); if (had) return had; const x = i * P, z = k * P, near = all.filter((b) => b[0] < x + G && b[1] > x - G && b[4] < z + G && b[5] > z - G), c = [...new Set(near.filter((b) => b[0] <= x && b[1] >= x && b[4] <= z && b[5] >= z).map((b) => b[3]).filter((y) => !near.some((b) => b[2] < y + 1.75 && b[3] > y + .46)).map((y) => +y.toFixed(2)))].map((y) => ({ y, seen: false })); cols.set(id, c); return c; };
  const q: [number, number, number][] = [], push = (i: number, k: number, y: number): void => { for (const f of at(i, k)) if (!f.seen && Math.abs(f.y - y) < .46) { f.seen = true; q.push([i, k, f.y]); } }, from = card.spots.stop!.at; push(Math.round(from.x / P), Math.round(from.z / P), from.y);
  while (q.length) { const [i, k, y] = q.pop()!; push(i + 1, k, y); push(i - 1, k, y); push(i, k + 1, y); push(i, k - 1, y); }
  const reached = (p: { x: number; y: number; z: number }): boolean => { for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (at(Math.round(p.x / P) + i, Math.round(p.z / P) + k).some((f) => f.seen && Math.abs(f.y - p.y) < .6)) return true; return false; };
  const places = [...Object.entries(card.spots).map(([n, m]) => [n, m.at] as const), ...zone.camps.flatMap((c) => c.bands[0]!.map((f, i) => [`${c.id} ${i + 1}`, f.at] as const)), ...zone.levers!.map((l) => [l.id, l.at] as const), ...zone.people!.stands.map((p) => [p.id, p.at] as const), ...zone.people!.rounds.flatMap((r) => r.along.map((p, i) => [`${r.id} ${i}`, p] as const)), ['the village', card.joins![0]!.at] as const];
  expect(places.filter(([, p]) => !reached(p)).map(([n]) => n)).toEqual([]);
});
test('there is always somewhere to go from what he calls, and he says it before it comes', () => {
  const him = { x: .4, y: 0, z: -24 }, heard: Order[] = [], came: Order[] = []; let share = 1, both = 0; const o = new Orders((w) => { heard.push(...w); if (w.length > 1) both++; }, (w) => { came.push(w); });
  const safe = (): boolean => { for (let x = KITCHEN.x0 + 1.6; x < KITCHEN.x1 - .4; x += .2) if (!o.all.some((c) => touches(c.what, { x, y: 0, z: him.z }))) return true; return false; };
  for (let t = 0; t < 90; t += 1 / 60) { share = 1 - t / 100; o.tick(1 / 60, share, him); expect(safe(), `${t}`).toBe(true); } expect(came.length).toBeGreaterThan(8); expect(both).toBeGreaterThan(1); expect(heard.slice(0, came.length)).toEqual(came); expect(TIMES.warns).toBeGreaterThan(1);
  for (let t = 0; t < 12; t += 1 / 60) o.tick(1 / 60, 1, { x: 8 }); expect(heard.at(-1)).toBe('plates'); expect(ORDERS.fire.takes + ORDERS.soup.takes).toBeLessThan(.4);
});
test('a cable let go makes everybody in the house stagger, at the end of each swing, and then it hangs still', () => {
  const p = card.spots.gaming!.at, reels: number[] = [], foe = { awake: true, alive: true, yielded: false, st: 'fight', pos: p, kind: { elite: false }, reel: (s: number) => { reels.push(s); } }, far = { ...foe, pos: { x: 0, y: 250, z: 0 }, reel: () => { throw new Error('he is not in the house'); } };
  const e = swinging({ hero: { pos: p }, fight: { foes: [foe, far] }, cam: { shake() {} }, sound() {} } as unknown as Game); e.tick!(1); expect(reels).toEqual([]); expect(cable('golden-carp.cable 3')).toBe(3); expect(cable('golden-carp.cable 4')).toBe(-1); expect(inHouse(card.spots.deck!.at)).toBe(true);
  parts(); let most = 0; for (let t = 0; t < SWAY.lasts + 1; t += 1 / 60) { e.tick!(1 / 60); most = Math.max(most, Math.abs(leans())); } expect(reels.length).toBeGreaterThan(4); expect(reels.length).toBeLessThan(8); expect(most).toBeGreaterThan(.8); expect(swings()).toBe(false); e.stop();
});
test('it costs no more than it may, and a net hangs under the window', () => {
  const { look, lamps } = shapes({ phone: false }), n = Object.values(look.shapes).reduce((k, s) => k + s.triangles, 0); console.log('triangles', n, 'lamps', lamps!.length); expect(n).toBeLessThan(200_000); const w = card.spots.window!.at; expect(w.z + 108).toBeGreaterThan(NET.z0); expect(w.z + 108).toBeLessThan(NET.z1);
});
