// Two who quarrel in the street, and whoever comes to look on (src/zone/quarrel.ts), over the crowd's own people and their posts (src/town/crowd.ts).
import { afterEach, expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Crowd, type World } from '../../src/town/crowd';
import type { Zone } from '../../src/zone/open';
import { planOf, street } from '../../src/zone/people';
import { pairs, Quarrel, QUARREL, siteOf } from '../../src/zone/quarrel';

const p = (x: number, z: number): Vec => ({ x, y: 0, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const folk = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `f${i}`, pos: p(-6 + i * 1.7, i % 2 ? 2 : -2), free: i % 3 !== 2 }));
afterEach(() => { street.folk = null; street.posts.clear(); });

test('the two are near one another and before his eyes, and the ring is open towards him', () => {
  const all = folk(9), hero = p(0, -11), [two] = pairs(all, hero, () => true); expect(two!.every((f) => f.free)).toBe(true); expect(flat(two![0].pos, two![1].pos)).toBeLessThan(QUARREL.pair);
  const s = siteOf(two!, all, hero, () => 0)!; expect(flat(s.posts[0], s.posts[1])).toBeCloseTo(QUARREL.apart, 1); const to = Math.atan2(hero.x - s.at.x, hero.z - s.at.z);
  for (const r of s.ring) expect(Math.cos(Math.atan2(r.x - s.at.x, r.z - s.at.z) - to)).toBeLessThan(0.85);
});
test('no quarrel where there is no room for a ring, nobody to look on, or he stands in the middle of it', () => {
  const all = folk(9), hero = p(0, -11), [two] = pairs(all, hero, () => true); expect(siteOf(two!, all, hero, (_, x) => (Math.abs(x - (two![0].pos.x + two![1].pos.x) / 2) < 0.6 ? 0 : null))).toBeNull(); expect(siteOf(two!, [...two!], hero, () => 0)).toBeNull(); expect(pairs(all.slice(0, 5), p(-3, 0), () => true)).toEqual([]);
});

/** a street with ten people, whom the real crowd moves */
function scene(calm = { now: true }) {
  const crowd = new Crowd(), hero = p(0, -11), paid: string[] = []; let offers: readonly { word: string; press(): void }[] = [];
  crowd.add(planOf({ rounds: [], stands: folk(10).map((f) => ({ id: f.id, at: f.pos, facing: 0, role: 'customer' as const })) }, 'street').plan);
  const o = { get calm() { return calm.now; }, marks() {}, tasks() {}, soon() {}, offers: (all: typeof offers) => { offers = all; }, haul: { gives: (_: unknown, from: string) => { paid.push(from); } }, visit: { earner: { errand: () => ({ xp: 1, coins: 1 }) } }, game: { hero: { pos: hero }, sound() {} }, fight: { foes: [], seesAt: () => true, place: { phys: { cast: () => null, below: () => ({ t: 0.9 }) } } } } as unknown as Zone;
  const w: World = { hero, vel: p(0, 0), rain: 0, danger: [], keep: [], posts: street.posts, ready: () => true, feel: () => 0 }, walk = (secs: number, each?: () => void): void => { for (let i = 0; i < secs * 30; i++) { crowd.tick(1 / 30, w); each?.(); } };
  walk(2); street.folk = () => [...crowd.awake].filter((a) => !street.posts.has(a.who.id)).map((a) => ({ id: a.who.id, pos: a.pos, free: true })); const at = new Map([...crowd.awake].map((a) => [a.who.id, { ...a.pos }]));
  return { crowd, walk, q: new Quarrel(o, () => 0.5), at, paid, hero, press: () => { offers[0]!.press(); }, offered: () => offers.map((x) => x.word) };
}
test('people come and stand round the two, and face them; parted, they clap, and all go back to where they were', () => {
  const s = scene(); let on: unknown = true; const tick = (): void => { on = s.q.tick(1 / 30); }; s.walk(14, tick); expect(on).toBe(true); expect(street.posts.size).toBeGreaterThan(5);
  const there = [...s.crowd.awake].filter((a) => street.posts.has(a.who.id)); for (const a of there) { const post = street.posts.get(a.who.id)!; expect(flat(a.pos, { ...post, y: 0 }), a.who.id).toBeLessThan(0.3); expect(Math.cos(a.facing - Math.atan2(post.look.x - a.pos.x, post.look.z - a.pos.z)), a.who.id).toBeGreaterThan(0.8); }
  for (const a of there) for (const b of there) if (a !== b) expect(flat(a.pos, b.pos)).toBeGreaterThan(0.6);
  expect(s.offered()).toEqual(['Part them']); s.press(); expect(s.paid).toEqual(['Quarrel']); s.walk(1, tick); expect(there.some((a) => a.job === 'watch')).toBe(true); expect(s.offered()).toEqual([]);
  s.walk(14, tick); expect(on).toBe(false); expect(street.posts.size).toBe(0); for (const a of s.crowd.awake) expect(flat(a.pos, s.at.get(a.who.id)!), a.who.id).toBeLessThan(0.4);
});
test('left alone it ends by itself and pays nothing; a fight ends it at once', () => {
  const s = scene(); let on: unknown = true; for (let t = 0; t < 90 && on === true; t++) s.walk(1, () => { if (on === true) on = s.q.tick(1 / 30); }); expect(on).toBe(false); expect(s.paid).toEqual([]); expect(street.posts.size).toBe(0);
  const calm = { now: true }, f = scene(calm); f.walk(6, () => { f.q.tick(1 / 30); }); expect(street.posts.size).toBeGreaterThan(2); calm.now = false; expect(f.q.tick(1 / 30)).toBe(false); expect(street.posts.size).toBe(0);
});
test('with nobody about it says that it could not come', () => { const s = scene(); street.folk = () => []; let on: unknown = true; for (let i = 0; i < 40 * 30 && on === true; i++) on = s.q.tick(1 / 30); expect(on).toBe('none'); });
