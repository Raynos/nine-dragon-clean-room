import { expect, test } from 'vitest';
import { CARDS } from '../../src/zone/city/district';
import { lines, linesFor, progress, ships, crateOnRope } from '../../src/zone/supply/timetable';
import { point, sites } from '../../src/zone/supply/sites';
import type { Vec } from '../../src/core/hook';

const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// An old candidate for the Well at 3 211 36.5 lay in the open shaft. Also catch
// anyone putting a stop-to-stop flight back into a walking spline.
test('work stops sit on the walk, every transfer uses an open travel post or the two ends of the long hoist', () => {
  const posts = CARDS.filter(c => c.open).flatMap(c => Object.keys(c.stops ?? {}).map(k => c.spots[k].at));
  const each = lines.flatMap(r => r.hands);
  expect(each).toHaveLength(16);
  expect(linesFor('breakfast').hands[2].at).toEqual({ x: -25.5, y: 211, z: 30.5 });
  for (const route of lines) for (const [i, h] of route.hands.entries()) {
    expect(Math.min(...h.track.map(p => gap(p.at, point(sites[h.site]))))).toBeLessThan(.46);
    expect(h.last - h.first).toBeGreaterThan(5);
    if (!i) continue;
    const prev = route.hands[i - 1];
    expect(h.first - prev.last).toBeGreaterThan(8);
    const ship = prev.track.at(-1)!.at, receive = h.track[0].at;
    if (h.site === 'shelf') {
      expect(ship.y - receive.y).toBeCloseTo(69.9);
      continue;
    }
    for (const at of [ship, receive]) expect(Math.min(...posts.map(p => gap(at, p)))).toBeLessThan(.65);
  }
});

test('a box has one owner. Hands lift, carry it to the next post, set it down, then carry the returns in reverse', () => {
  for (const line of lines) {
    let last = line.hands.map(h => progress(line, h, 0).at);
    const carried = new Set<string>();
    let most = 0, speed = 0;
    for (let t = .125; t < line.cycle * 1.1; t += .125) {
      const here = line.hands.map(h => progress(line, h, t));
      most = Math.max(most, here.filter(f => f.lift > 0).length);
      for (const [i, f] of here.entries()) {
        speed = Math.max(speed, gap(last[i], f.at) * 8);
        if (f.lift === 1 && f.walk) carried.add(i + '/' + f.back);
      }
      last = here.map(f => f.at);
    }
    expect(most).toBe(1);
    expect(speed).toBeLessThan(2.3);
    expect(carried.size).toBe(2 * line.hands.length);
    const outgoing = ships(line, 0);
    expect(outgoing).toBeGreaterThan(8);
    expect(ships(line, line.cycle)).toBeCloseTo(outgoing + line.cycle);
  }
});

test('blue binding descends between the existing hoist loads and rises back as a bare frame', () => {
  const route = linesFor('bedding'), [a, b] = route.hands;
  const mid = (a.last + b.first) / 2;
  expect(crateOnRope(route, mid - route.offset)?.at.y).toBeCloseTo(216, 0);
  expect(crateOnRope(route, 2 * route.arrive - mid - route.offset)?.back).toBe(true);
  expect(crateOnRope(route, route.arrive - route.offset)).toBeNull();
});

test('between loads the handlers sort empty racks along the same route and return before their call', () => {
  const line = linesFor('wind'), desk = line.hands[1];
  const sorting = Array.from({ length: 41 }, (_, n) => progress(line,desk,n*.5));
  expect(sorting.some(q => q.walk)).toBe(true);
  expect(sorting.every(q => !q.carrying)).toBe(true);
  expect(progress(line,desk,desk.first-line.offset).at).toEqual(desk.track[0].at);
});
