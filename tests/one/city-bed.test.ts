import { expect, test, vi } from 'vitest';
import { CITY, CityBed, SPEAKS } from '../../src/one/city-bed';
import { LAYERS, OneSound } from '../../src/one/sound';
import { HEIGHTS } from '../../src/sound/score';

const at = (y: number, more = {}) => ({ at: { x: 0, y, z: 0 }, foes: [], quiet: false, ...more }), ear = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0 } };

test('one mix for each height, of layers there are', () => {
  expect(CITY).toHaveLength(HEIGHTS.length); for (const [mix] of CITY) for (const l of Object.keys(mix)) expect(Object.keys(LAYERS)).toContain(l);
});
test('the city has its own sound, whatever the last mission ended with, and a mission has its own again', () => {
  const one = new OneSound({ play: vi.fn(), into: () => null }); one.at('m1', 'fong', 'city'); expect(one.want.town).toBe(0);
  one.update(1 / 60, ear, at(250)); expect(one.want.town).toBe(CITY[2]![0].town); expect(one.want.below).toBe(CITY[2]![0].below);
  one.at('m2', 'wall', 'wall'); one.update(1 / 60, ear, null); expect(one.want.town).toBeLessThan(1); one.update(1 / 60, ear, at(200)); expect(one.want.market).toBe(CITY[1]![0].market);
});
test('it steps back while somebody speaks, and comes again', () => {
  const bed = new CityBed(), full = bed.hear(at(250))![0].town!; expect(bed.hear(at(250))).toBeNull();
  expect(bed.hear(at(250, { said: true }))![0].town).toBeCloseTo(full * SPEAKS); expect(bed.hear(at(250, { said: true }))).toBeNull(); expect(bed.hear(at(250))![0].town).toBe(full);
  expect(bed.hear(at(250, { quiet: true }))![0].town).toBeCloseTo(full * SPEAKS); bed.hear(at(250));
  const man = (x: number) => ({ alive: true, awake: true, pos: { x, y: 250, z: 0 } }); expect(bed.hear(at(250, { foes: [man(60)] }))).toBeNull(); expect(bed.hear(at(250, { foes: [man(6)] }))![0].town).toBeCloseTo(full * SPEAKS);
});
test('to and fro at a border it stays what it was', () => {
  const bed = new CityBed(); bed.hear(at(250)); for (const y of [241, 239, 241, 236]) expect(bed.hear(at(y))).toBeNull(); expect(bed.hear(at(230))![0].market).toBe(CITY[1]![0].market); expect(bed.hear(at(243))).toBeNull(); expect(bed.hear(at(247))).not.toBeNull();
});
test('a place apart keeps its own bed, which steps back in a fight, and none of the city\'s', () => {
  const one = new OneSound({ play: vi.fn(), into: () => null }); one.at('drains', 'x', 'drains'); const full = one.want.drips; expect(full).toBeGreaterThan(0.3); expect(one.want.pumps).toBeGreaterThan(0.1);
  one.update(1 / 60, ear, at(0, { apart: true })); expect(one.want.drips).toBe(full); expect(one.want.market).toBe(0);
  const man = { alive: true, awake: true, pos: { x: 6, y: 0, z: 0 } }; one.update(1 / 60, ear, at(0, { apart: true, foes: [man] })); expect(one.want.drips).toBeCloseTo(full * SPEAKS); one.update(1 / 60, ear, at(0, { apart: true })); expect(one.want.drips).toBeCloseTo(full);
});
