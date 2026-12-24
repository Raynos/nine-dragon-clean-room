// The cats of the western stair: they sit at home until somebody carries fish past them, come after him in a row, eat, and walk home; and nobody and nothing stands in the way up.
import { expect, it } from 'vitest';
import { along, at, BOWL, Cats, EATS, LONG, NOTICE, on, RUN } from '../../src/districts/temple-stair-low/cats';
import { homeSolids, people } from '../../src/districts/temple-stair-low/home';
import { STREETS } from '../../src/districts/temple-stair-low/plan';
import { zone } from '../../src/districts/temple-stair-low/zone';

const DT = 1 / 60, him = { x: 0, y: 0, z: 0 }, puts = (s: number): void => { const { x, y, z } = at(s); Object.assign(him, { x, y, z }); };
/** he goes up at that pace; what each tick shows */
const climbs = (c: Cats, pace: number, see: (s: number) => void = () => {}): void => { for (let s = 0; s < LONG - 1.3; s += pace * DT) { puts(s); c.tick(DT, him); see(s); } };
it('has a way from the fish to the bowl that climbs 35 m, step by step', () => {
  expect(at(0).y).toBe(STREETS[0]); expect(at(LONG).y).toBeCloseTo(STREETS[2], 1); let y = 0; for (let s = 0; s <= LONG; s += .05) { const q = at(s); expect(q.y).toBeGreaterThanOrEqual(y - .001); if (y) expect(q.y - y).toBeLessThan(.36); y = q.y; }
  for (const s of [3, 20, 41, 60]) { const q = along(at(s)); expect(Math.abs(q.s - s)).toBeLessThan(.4); expect(q.off).toBeLessThan(.4); }
});
it('leaves whoever carries nothing alone', () => { const c = new Cats(14); climbs(c, 4); expect(c.after).toBe(0); for (const x of c.all) { expect(Math.abs(x.s - x.home)).toBeLessThan(.6); expect(x.sits).toBe(1); } });
for (const [name, many, pace] of [['walking', 14, 2], ['running', 14, 5], ['on a phone', 9, 4]] as const) it(`comes after him with the fish, all of them, and none through him (${name})`, () => {
  const c = new Cats(many); c.tells(1); let most = 0; climbs(c, pace, () => { for (const x of c.all) most = Math.max(most, x.pace); }); expect(c.after).toBe(many); expect(most).toBeLessThan(RUN * 1.4);
  for (let t = 0; t < 4; t += DT) c.tick(DT, him); const far = c.all.map((x) => Math.hypot(x.pos.x - him.x, x.pos.z - him.z)); expect(Math.min(...far)).toBeGreaterThan(.7); for (const x of c.all) expect(Math.abs(x.pos.y - at(x.s).y)).toBeLessThan(.25);
});
it('eats round the bowl, each at a place of its own, and then walks home', () => {
  const c = new Cats(14); c.tells(1); climbs(c, 4); c.tells(2); for (let t = 0; t < 9; t += DT) c.tick(DT, him); const bowl = on(2, BOWL.u, BOWL.v);
  c.all.forEach((x, i) => { expect(x.eats, String(i)).toBe(1); expect(Math.hypot(x.pos.x - bowl.x, x.pos.z - bowl.z)).toBeLessThan(1.1); for (const y of c.all.slice(i + 1)) expect(Math.hypot(x.pos.x - y.pos.x, x.pos.z - y.pos.z)).toBeGreaterThan(.2); });
  for (let t = 0; t < EATS + LONG / .7; t += DT) c.tick(DT, him); for (const x of c.all) { expect(Math.abs(x.s - x.home)).toBeLessThan(.6); expect(x.sits).toBe(1); }
});
it('begins nothing for a save in which they were fed long ago', () => { const c = new Cats(14); c.tells(2); puts(LONG); for (let t = 0; t < 2; t += DT) c.tick(DT, him); expect(c.all.every((x) => x.doing === 'home')).toBe(true); expect(NOTICE).toBeGreaterThan(3); });
it('leaves the way free: nobody and no box on it, or where the fish is taken and given', () => {
  const work = zone.jobs[0]!.work!, ends = work.kind === 'bring' ? [work.take.at, work.give.at] : []; expect(ends.length).toBe(2);
  for (const p of people.stands) { expect(along(p.at).off, p.id).toBeGreaterThan(.8); for (const q of ends) expect(Math.hypot(p.at.x - q.x, p.at.y - q.y, p.at.z - q.z), p.id).toBeGreaterThan(1); }
  for (const b of homeSolids()) for (const q of ends) expect(Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z)).toBeGreaterThan(Math.hypot(b.hx, b.hz) * .5 + .35);
});
