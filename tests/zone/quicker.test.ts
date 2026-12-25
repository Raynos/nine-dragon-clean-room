// The tracker's word for the travel stops: only on a long way, only when it saves more than half of it, and with the metres he really has to walk to the stop.
import { expect, it, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS } from '../../src/zone/city/district';
import { doors, long, road } from '../../src/zone/city/road';
import { keeps, KEPT, quicker, saysOf } from '../../src/zone/city/quicker';

const at = (x: number): Vec => ({ x, y: 0, z: 0 }), gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), flat = (a: Vec, b: Vec): number => gap(a, b);
const him = at(0), goal = at(1000), stops = [at(60), at(300), at(950)];

it('names the stop he can walk to soonest, with the metres on foot', () => {
  expect(quicker(him, goal, 1000, stops, flat)).toEqual({ stop: at(60), far: 60 });
  // (the nearest as the crow flies lies behind a wall: 200 m round it)
  expect(quicker(him, goal, 1000, [at(60), at(90), at(950)], (a, b) => (b.x === 60 ? 200 : gap(a, b)))).toEqual({ stop: at(90), far: 90 });
  expect(quicker(him, goal, 1000, [at(60), at(90), at(950)], (a, b) => (b.x === 60 ? null : gap(a, b)))).toEqual({ stop: at(90), far: 90 });
});
it('says nothing on a short way, nor when it saves less than half, nor when the same stop is next to both', () => {
  /* (480 m from the Station Road down to Seven Doors were a minute and a half, 58 m of it a bare stairwell, with a stop beside him) */ expect(quicker(him, at(480), 480, [at(40), at(470)], flat)).toEqual({ stop: at(40), far: 40 });
  expect(quicker(him, at(300), 300, [at(10), at(290)], flat)).toBeNull(); expect(quicker(him, goal, 1000, [at(300), at(700)], flat)).toBeNull();
  expect(quicker(him, at(100), 1000, [at(50)], flat)).toBeNull(); expect(quicker(him, goal, 1000, [], flat)).toBeNull(); expect(quicker(him, goal, 1000, stops, () => null)).toBeNull(); expect(quicker(him, goal, Infinity, stops, flat)).toBeNull();
});
it('holds its choice for some seconds, tells the metres as he walks, and is silent while a beat plays', () => {
  const foot = vi.fn(flat), says = keeps(stops, foot); expect(says(him, goal, 1000, 0, false)).toBe('Quicker: travel stop, 60 m');
  const asked = foot.mock.calls.length; expect(says(at(30), goal, 970, 1, false)).toBe('Quicker: travel stop, 30 m'); expect(foot.mock.calls.length).toBe(asked + 1);
  expect(says(at(58), goal, 942, 2, false)).toBe('Quicker: open the map here'); const near = keeps([at(40), at(470)], flat), end = at(480); expect(near(him, end, 480, 0, false)).toBeDefined(); expect(near(at(200), end, 280, 1, false)).toBeDefined(); expect(near(at(200), end, 280, KEPT, false)).toBeUndefined();
  expect(says(him, goal, 1000, 20, true)).toBeUndefined(); expect(says(him, goal, 1000, 20, false)).toBe('Quicker: travel stop, 60 m');
});
it('forgets its choice at once when he has travelled, and the way is suddenly short', () => { const says = keeps(stops, flat); expect(says(him, goal, 1000, 0, false)).toBeDefined(); expect(says(at(950), goal, 50, 1, false)).toBeUndefined(); });
it('names the stop itself for the map and its sign, only while the line stands there', () => {
  const says = keeps(stops, flat); expect(says.at).toBeNull(); says(him, goal, 1000, 0, false); expect(says.at).toEqual(at(60)); says(him, goal, 1000, 1, true); expect(says.at).toBeNull(); says(him, at(100), 100, 9, false); expect(says.at).toBeNull();
});
it('has a word that is true close by as well', () => { expect(saysOf(6.2)).toBe('Quicker: travel stop, 7 m'); expect(saysOf(3)).toBe('Quicker: open the map here'); });
it('knows one in the city itself between the first and second home of The Windows Still Dark, in good time', () => {
  const gates = doors(CARDS, () => true), foot = (a: Vec, b: Vec): number | null => { const way = road(a, b, CARDS, gates); return way && long(a, way, b); }, all = CARDS.filter((c) => c.open).flatMap((c) => Object.keys(c.stops ?? {}).flatMap((n) => c.spots[n]?.at ?? []));
  const from = { x: -174.8, y: 339.8, z: -109.1 }, to = { x: -49, y: 18.1, z: 110.5 }, whole = foot(from, to)!, before = performance.now(), found = quicker(from, to, whole, all, foot), ms = performance.now() - before;
  console.log(`${Math.round(whole)} m on foot; ${all.length} stops; ${JSON.stringify(found)}; ${ms.toFixed(1)} ms`); expect(whole).toBeGreaterThan(1000); expect(found!.far).toBeLessThan(whole / 2);
}, 60_000);
