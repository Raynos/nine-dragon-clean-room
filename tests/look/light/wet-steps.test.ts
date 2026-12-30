import { expect, it } from 'vitest';
import type { Footfall } from '../../../src/audio/body-sounds';
import { DryingSteps, airborne, front } from '../../../src/look/light/wet-steps';
import { StepSpray } from '../../../src/look/light/step-spray';
import { Ripples } from '../../../src/look/light/reflections';

const step = (patch: Partial<Footfall> = {}): Footfall => ({
  pos: { x: 10, y: 250, z: 8 }, side: 'L', wet: true, landing: false,
  surface: 'stone', speed: 5, strength: .58, facing: 0, ...patch,
});
const paved = () => 250;

it('remembers water on each sole and transfers less with each dry step', () => {
  const s = new DryingSteps(paved);
  expect(s.take(step({ wet: false }))).toBeUndefined();
  const a = s.take(step())!;
  expect(a.splash).toBeGreaterThan(0);
  expect(s.take(step({ side: 'R', wet: false }))).toBeUndefined();
  const b = s.take(step({ wet: false, surface: 'wood' }))!;
  const c = s.take(step({ wet: false, surface: 'wood' }))!;
  expect(b.splash).toBe(0);
  expect(b.water).toBeGreaterThan(c.water);
  expect(c.life).toBeGreaterThan(a.life);
  expect(a.pos.z).toBeLessThan(8);
  s.advance(30);
  expect(s.marks).toHaveLength(0);
  expect(s.take(step({ wet: false }))).toBeUndefined();
});

it('never draws a print across two heights, on an absent platform or under a teleport', () => {
  const ledge = new DryingSteps((x, y, z) => z > 7.95 ? y : y - .2);
  expect(ledge.take(step())).toBeUndefined();
  const s = new DryingSteps(() => undefined);
  expect(s.take(step())).toBeUndefined();
  const road = new DryingSteps(paved);
  road.take(step());
  expect(road.take(step({ wet: false, pos: { x: 60, y: 250, z: 8 } }))).toBeUndefined();
  expect(road.marks).toHaveLength(1);
});

it.each([0, 1.1, 3.2, -1.4])('lays the tread and throws drops from a pitched eave at heading %f', facing => {
  const board = (x: number, z: number) => 250 - .12 * (x - 10) + .33 * (z - 8);
  let probes = 0;
  const slope = new StepSpray((x, _, z) => { probes++; return board(x, z); }, false);
  try {
    const mark = slope.take(step({ facing, surface: 'wood' }));
    expect(mark).toBeDefined();
    expect(mark!.pos.y).toBeCloseTo(board(mark!.pos.x, mark!.pos.z), 5);
    // A thin film on this pitch cannot sustain a circular puddle.
    expect(mark!.spread).toBe(0);
    expect(probes).toBeLessThanOrEqual(5);
    slope.advance(.12);
    slope.draw({ x: 9, y: 253, z: 6 }, 0);
    const g = slope.mesh.geometry, base = g.getAttribute('iPoint');
    expect(g.instanceCount).toBeGreaterThan(2);
    for (const name of ['iAcross', 'iAlong']) {
      const a = g.getAttribute(name);
      const x = base.getX(0) + a.getX(0), z = base.getZ(0) + a.getZ(0);
      expect(base.getY(0) + a.getY(0) - board(x, z)).toBeCloseTo(.026, 4);
    }
    for (let i = 1; i < g.instanceCount; i++)
      expect(base.getY(i) - board(base.getX(i), base.getZ(i))).toBeGreaterThan(.026);
  } finally { slope.dispose(); }
});

it('rejects the narrow step between two boards even if a single probe could read it as a pitch', () => {
  const s = new DryingSteps((_, y, z) => z > 8.01 ? y + .053 : y);
  expect(s.take(step({ facing: 0 }))).toBeUndefined();
});

it('keeps the fast front on the same tread and throws a higher crown on landing', () => {
  const road = new DryingSteps(paved);
  const run = road.take(step())!, jump = road.take(step({ strength: 1, landing: true }))!;
  expect(front(.1)).toBeLessThan(front(.3));
  expect(front(.3)).toBeLessThan(.55);
  expect(jump.splash).toBeGreaterThan(run.splash);
  expect(airborne(0, 1.8)).toBe(0);
  expect(airborne(.1, 1.8)).toBeCloseTo(.131, 3);
  expect(airborne(.4, 1.8)).toBe(0);
  const stair = new DryingSteps((x, y, z) => z < 7.74 ? y - .2 : y);
  const print = stair.take(step())!;
  expect(print.spread).toBeLessThan(run.spread);
  expect(print.spread).toBeLessThan(.29);
});

it('bounds the active trail and ages it on the simulation clock, independent of frame rate', () => {
  const s = new DryingSteps(paved);
  for (let i = 0; i < 800; i++) s.take(step());
  expect(s.marks.length).toBeLessThanOrEqual(48);
  const first = s.marks[0]!;
  s.advance(0);
  expect(first.age).toBe(0);
  for (let i = 0; i < 60; i++) s.advance(1 / 60);
  expect(first.age).toBeCloseTo(1, 5);
  s.advance(30);
  expect(s.marks).toHaveLength(0);
});

it('submits just one batch, reduces spray on touch, and drops the draw after drying', () => {
  const eye = { x: 10, y: 252, z: 9 };
  const waves = new Ripples();
  const sample = (phone: boolean) => {
    const s = new StepSpray(paved, phone);
    for (let i = 0; i < 6; i++) s.draw(eye, 0, waves);
    expect(s.mesh.visible).toBe(false);
    const m = s.take(step({ strength: 1, landing: true }))!;
    s.advance(.105);
    s.draw(eye, 0, waves);
    expect(m.age).toBe(.105);
    const count = s.mesh.geometry.instanceCount;
    expect(count).toBeGreaterThan(3);
    s.draw({ ...eye, y: 249 }, 0, waves);
    expect(s.mesh.visible).toBe(false);
    s.advance(1);
    s.draw(eye, 0, waves);
    expect(s.mesh.geometry.instanceCount).toBe(1);
    s.advance(30);
    s.draw(eye, 0, waves);
    expect(s.mesh.visible).toBe(false);
    s.dispose();
    return count;
  };
  expect(sample(true)).toBeLessThan(sample(false));
});
