// The thief who runs off with somebody's bag (src/zone/thief.ts) and how he runs away over the people's ways (src/zone/flight.ts).
import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { between, FLIGHT, flees, hides, netOf, roomFrom, type Net } from '../../src/zone/flight';
import type { People } from '../../src/zone/people';
import { comesOut, THIEF } from '../../src/zone/thief';

const p = (x: number, z = 0): Vec => ({ x, y: 0, z }), free = (): boolean => true, near = (net: Net, q: Vec): number => net.at.reduce((b, a, i) => (between(a, q) < between(net.at[b]!, q) ? i : b), 0);
const street = netOf([[p(-30), p(0), p(30)]], free);

test('he runs away from the hero, and where there is no way out he stays or slips by him', () => {
  const to = (from: number, hero: Vec, past = false): number => { const line = flees(street, near(street, p(from)), hero, -1, past); return line.length ? street.at[line.at(-1)!]!.x : NaN; };
  expect(to(0, p(-10))).toBeGreaterThan(20); expect(to(0, p(10))).toBeLessThan(-20);
  expect(to(29, p(20)), 'cornered').toBeNaN(); expect(to(29, p(26), true), 'past him').toBeLessThan(0);
});
test('ways that come near each other are one net, unless something stands between them, and no way leads by a gang', () => {
  const ways = [[p(-30), p(30)], [p(10, 1.5), p(10, 40)]]; expect(roomFrom(netOf(ways, free), 0)).toBeCloseTo(100, -1); expect(roomFrom(netOf(ways, () => false), 0)).toBeCloseTo(60, 0);
  const gang = netOf(ways, free, (q) => between(q, p(0)) > THIEF.gang); expect(Math.min(...gang.at.map((q) => between(q, p(0))))).toBeGreaterThan(THIEF.gang); expect(roomFrom(gang, 0)).toBeLessThan(25);
});
test('once nobody is after him he goes out of sight by the shortest way', () => {
  const end = (seen: (q: Vec) => boolean): number => { const l = hides(street, near(street, p(0)), seen); return l.length ? street.at[l.at(-1)!]!.x : NaN; };
  expect(end(({ x }) => x > -12)).toBeCloseTo(-12, 0); expect(end(({ x }) => x > -20 && x < 9)).toBeCloseTo(9, 0); expect(end(() => true), 'nowhere').toBeNaN(); expect(end(() => false), 'he is').toBeNaN();
});
test('he comes out where nobody sees him, but near to where one would', () => {
  const seen = ({ x }: Vec): boolean => x > -14, n = comesOut(street, p(0, 3), seen), at = street.at[n]!; expect(seen(at)).toBe(false); expect(at.x).toBeGreaterThan(-20); expect(between(at, p(0, 3))).toBeGreaterThan(THIEF.far);
  expect(comesOut(street, p(0, 3), () => true), 'everything is in his sight').toBe(-1); expect(comesOut(street, p(0, 60), seen), 'too far from here').toBe(-1); expect(comesOut(netOf([[p(0), p(20)]], free), p(-13), () => false), 'too short a way').toBe(-1);
});
test('he keeps out of the gap behind the stalls where there is another way', () => {
  const net = netOf([[p(-30, 2), p(30, 2)], [p(-30, -3), p(30, -3)], [p(0, 2), p(0, -3)]], free); net.to.forEach((l, i) => { for (const t of l) if (net.at[i]!.z > 1 && net.at[t.n]!.z > 1) t.dear = FLIGHT.dear; });
  const line = flees(net, near(net, p(0, 2)), p(-18, 2)); expect(net.at[line.at(-1)!]!.z).toBe(-3); expect(net.at[line.at(-1)!]!.x).toBeGreaterThan(8);
});

/** s until a hero has him who runs straight at him at so many m/s, 2 s after the crash, and needs .8 s to turn round when he slips by */
function chase(net: Net, start: number, from: Vec, v: number): number {
  const dt = 1 / 30, h = { ...from }, q = { ...net.at[start]! }; let line: number[] = [], goal = -1, think = 0, dart = 0, stun = 0, darts = roomFrom(net, start) < THIEF.room ? 2 : 1;
  for (let t = 0; t < THIEF.about; t += dt) {
    const e = between(q, h); if (t > THIEF.first && e < THIEF.reach && dart <= 0 && !darts) return t;
    if (t > THIEF.first && darts && e < THIEF.near) { darts--; dart = THIEF.dart; stun = t + 0.8; line = flees(net, near(net, q), h, -1, true); goal = line.at(-1) ?? -1; think = THIEF.dart; } else if ((think -= dt) <= 0) { line = flees(net, near(net, q), h, goal); goal = line.at(-1) ?? -1; think = THIEF.thinks; }
    let s = (dart > 0 ? THIEF.slips : t < THIEF.tires ? THIEF.pace : THIEF.tired) * dt; dart -= dt;
    while (line.length && s > 0) { const g = net.at[line[0]!]!, d = between(g, q); if (d <= s) { Object.assign(q, g); line.shift(); s -= d; } else { for (const k of ['x', 'y', 'z'] as const) q[k] += (g[k] - q[k]) / d * s; s = 0; } }
    if (t > 2 && t > stun) { const f = Math.max(0.01, Math.hypot(q.x - h.x, q.z - h.z)), m = Math.min(f, v * dt); h.x += (q.x - h.x) / f * m; h.z += (q.z - h.z) / f * m; h.y = q.y; }
  }
  return Infinity;
}
const files = import.meta.glob<People>('../../src/districts/*/people.ts', { import: 'people' });
test('in every district with ways enough he can be caught at a sprint, and not at once', { timeout: 60000 }, async () => {
  const slow: number[] = [], quick: number[] = [];
  for (const [file, get] of Object.entries(files)) {
    const people = await get(); if (!people) continue; const net = netOf([...people.rounds.map((r) => r.along), ...(people.crowd?.places.filter((x) => x.does === 'walks').map((x) => x.along) ?? [])], free), times: number[] = [];
    for (let i = 0; i < net.at.length; i += Math.ceil(net.at.length / 8)) { const hero = { ...net.at[i]!, x: net.at[i]!.x + 1 }, n = comesOut(net, hero, () => false); if (n < 0) continue; times.push(chase(net, n, hero, 8.6)); quick.push(times.at(-1)!); slow.push(chase(net, n, hero, 6)); }
    if (times.length) { expect(Math.max(...times), file).toBeLessThan(25); expect(Math.min(...times), file).toBeGreaterThan(3.5); }
  }
  const half = (l: number[]): number => l.sort((a, b) => a - b)[l.length >> 1]!; console.log(`sprint ${half(quick).toFixed(1)} s, run ${half(slow).toFixed(1)} s`); expect(half(slow)).toBeGreaterThan(half(quick) * 1.25);
});
