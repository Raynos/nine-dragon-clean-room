// The events that change a street for a few minutes (src/zone/open/happens.ts), and what people do in a shower (src/town/crowd.ts, `shelters`).
import { afterEach, expect, test } from 'vitest';
import { Crowd, type World } from '../../src/town/crowd';
import { CARDS } from '../../src/zone/city/district';
import { cityIs, type Weather } from '../../src/zone/city/now';
import type { Zone } from '../../src/zone/open';
import { Happens, HAPPENS } from '../../src/zone/open/happens';
import { planOf, street } from '../../src/zone/people';

afterEach(() => { cityIs(null); street.event = null; });
const rains = (o: Partial<Weather>): void => { cityIs({} as never, { where: () => null, round: async () => {}, stands: () => true, phone: false, indoors() {}, power: () => false, weather: { now: 0, dry: () => false, begins() {}, ...o } }); };
const open = CARDS.find((c) => c.number > 0)!, { min, max } = open.box, zone = (calm = true, at = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }): Zone => ({ calm, place: 'city', /* (he is no beginner any more: open/trouble.ts) */ clock: { now: 1e4 }, visit: { file: {}, quests: {} }, game: { hero: { pos: at } } }) as never;
const all = (log: string[], secs: number) => ['one', 'two'].map((id) => ({ id, can: () => true, begin: () => { log.push(id); let left = secs; return (dt: number) => (left -= dt) > 0; } }));

test('one event at a time, in turn, and minutes between them', () => {
  rains({}); const log: string[] = [], h = new Happens(zone(), all(log, 30), () => 0); let t = 0; const until = (n: number): number => { while (log.length < n && t < 5000) { h.tick(1); t++; } return t; };
  const first = until(1), second = until(2); expect(first).toBeGreaterThanOrEqual(HAPPENS.first[0]); expect(second - first).toBeGreaterThanOrEqual(HAPPENS.every[0] + 29); until(3); expect(log).toEqual(['one', 'two', 'one']);
});
test('none begins in a fight, nor between the districts', () => {
  rains({}); const log: string[] = []; for (const o of [zone(false), zone(true, { x: 9000, y: 0, z: 9000 })]) { const h = new Happens(o, all(log, 5), () => 0); for (let t = 0; t < 2000; t++) h.tick(1); } expect(log).toEqual([]);
});
test('a shower does not begin where a roof keeps him dry', () => {
  let begun = 0; rains({ dry: () => true, begins: () => { begun++; } }); const h = new Happens(zone(), undefined, () => 0); for (let t = 0; t < 1000; t++) h.tick(1); expect(begun).toBe(0);
  rains({ dry: () => false, begins: () => { begun++; } }); for (let t = 0; t < 30; t++) h.tick(1); expect(begun).toBe(1);
});
test('in a shower whoever has no umbrella runs under the awning, and goes on when it is over', () => {
  const crowd = new Crowd(), p = (x: number, z: number) => ({ x, y: 0, z }); crowd.add(planOf({ stands: [{ id: 'reads', at: p(3, 0), facing: 0, role: 'customer' }], rounds: [{ id: 'walks', along: [p(-12, 0), p(12, 0)], stops: [{ at: 0, secs: 2 }, { at: 1, secs: 2 }] }, { id: 'umbrella', along: [p(-12, 1), p(12, 1)], stops: [{ at: 0, secs: 2 }, { at: 1, secs: 2 }] }] }, 'street').plan);
  const awning = ({ z }: { z: number }): boolean => z > 4 && z < 6, w = (rain: number): World => ({ hero: p(0, -9), vel: p(0, 0), rain, danger: [], keep: [], ready: () => true, feel: () => 0, dry: awning, covered: ({ id }) => id.endsWith('umbrella') });
  const run = (rain: number, secs: number): void => { for (let i = 0; i < secs * 30; i++) crowd.tick(1 / 30, w(rain)); }, where = (id: string) => [...crowd.awake].find((a) => a.who.id === `street/${id}`)!.pos;
  run(0, 3); expect(where('reads').z).toBeCloseTo(0, 0); run(1.2, 9); for (const id of ['reads', 'walks']) expect(awning(where(id)), id).toBe(true); expect(Math.hypot(where('reads').x - where('walks').x, where('reads').z - where('walks').z)).toBeGreaterThan(0.5); expect(where('umbrella').z).toBeLessThan(3);
  run(0, 6); expect(Math.abs(where('reads').z)).toBeLessThan(0.3); expect(where('walks').z).toBeLessThan(2);
});
test('an event that could not come is no event: the next is looked for at once', () => {
  rains({}); const log: string[] = [], none = { id: 'none', can: () => true, begin: () => { log.push('none'); return () => 'none' as const; } }, h = new Happens(zone(), [none, all(log, 5)[0]!], () => 0); for (let t = 0; t < HAPPENS.first[0] + 3 * HAPPENS.again; t++) h.tick(1); expect(log).toEqual(['none', 'one']);
});
