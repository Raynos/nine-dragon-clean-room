// The test course proves the metrics: the real hero through the real controller, just inside each number
// (it works) and just outside it (no timing works).
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../src/core/physics';
import { Place } from '../src/core/place';
import { buildCourse, FLOOR, type Course, type Lane } from '../src/course/course';
import { M } from '../src/metrics';
import { Bot, rig } from './bot';
import { hookUp, jumpAt, rideUpdraft, walkAt } from './runs';

let place: Place;
let course: Course;
beforeAll(async () => {
  course = buildCourse();
  place = new Place(await Physics.create(), course);
});

const proves = (id: keyof Course['stations'], how: (l: Lane) => boolean) => {
  it(`${id}: inside works`, () => expect(how(course.stations[id].inside)).toBe(true));
  it(`${id}: outside fails`, () => expect(how(course.stations[id].outside)).toBe(false));
};

describe('just inside works, just outside fails', () => {
  proves('step', (l) => walkAt(place, l));
  proves('slope', (l) => walkAt(place, l));
  proves('ledgeJump', (l) => jumpAt(place, l));
  proves('ledgeDoubleJump', (l) => jumpAt(place, l, { double: true }));
  proves('gapRun', (l) => jumpAt(place, l));
  proves('gapSprint', (l) => jumpAt(place, l, { sprint: true }));
  proves('gapDouble', (l) => jumpAt(place, l, { sprint: true, double: true }));
  proves('hook', (l) => hookUp(place, l, 1));
  proves('climb', (l) => hookUp(place, l, 2));
  proves('updraft', (l) => rideUpdraft(place, l).ok);
});

describe('the fair lanes, at the sizes the generator builds to', () => {
  const D = { ledgeJump: {}, ledgeDoubleJump: { double: true }, gapRun: {}, gapSprint: { sprint: true }, gapDouble: { sprint: true, double: true } };
  for (const [id, how] of Object.entries(D) as [keyof typeof D, { sprint?: boolean; double?: boolean }][]) {
    it(id, () => {
      const l = course.stations[id].design!;
      expect(l.value).toBeLessThan(course.stations[id].inside.value);
      expect(jumpAt(place, l, how)).toBe(true);
    });
  }
});

describe('speeds and heights', () => {
  /** the greatest of something over a run */
  const most = (b: Bot, secs: number, f: () => number) => { let m = -Infinity; b.run(secs, () => { m = Math.max(m, f()); return false; }); return m; };

  it('run and sprint reach their speeds on the flat and never pass them', async () => {
    const b = new Bot(await rig(), { x: 0, y: 50, z: 25 });
    b.stick(0, -1);
    const level = () => Math.hypot(b.hero.vel.x, b.hero.vel.z);
    const run = most(b, 1.5, level);
    expect(run).toBeLessThanOrEqual(M.runSpeed + 1e-6);
    expect(run).toBeGreaterThan(M.runSpeed * 0.99);
    b.pad.tap('dodge');
    b.run(M.dodgeTime + 0.7);
    expect(b.hero.sprinting).toBe(true);
    expect(level()).toBeCloseTo(M.sprintSpeed, 1);
  });

  it('one jump and two jumps reach their apex', async () => {
    const b = new Bot(await rig(), { x: 0, y: 50, z: 0 });
    b.pad.press('jump');
    b.run(0.27); b.pad.release('jump');
    b.run(1, () => b.hero.vel.y <= 0);
    const one = b.hero.pos.y - 50;
    b.pad.tap('jump');
    b.run(1, () => b.hero.vel.y <= 0 && b.hero.jumps === 2);
    const two = b.hero.pos.y - 50;
    for (const [got, metric] of [[one, M.jumpApex], [two, M.doubleJumpApex]]) {
      expect(got).toBeGreaterThanOrEqual(metric);
      expect(got).toBeLessThan(metric + 0.15);
    }
  });

  /** high over the rig's floor */
  const drop = async (h: number) => new Bot(await rig(), { x: 0, y: 50 + h, z: 0 });

  it('a fall stops at the cap; a dive at the top speed, steered or not; both land on their feet', async () => {
    const b = await drop(60);
    expect(most(b, 2, () => -b.hero.vel.y)).toBeCloseTo(M.freefallCap, 6);
    b.hero.teleport({ x: 0, y: 110, z: 0 });
    b.run(0.2);
    b.pad.tap('dodge');
    b.stick(1, 0);
    let top = 0, fall = 0;
    b.run(5, () => { top = Math.max(top, b.hero.speed); fall = Math.max(fall, -b.hero.vel.y); return b.hero.grounded; });
    expect(top).toBeCloseTo(M.topSpeed, 6);
    expect(fall).toBeGreaterThan(M.topSpeed * 0.9);
    expect(b.hero.grounded).toBe(true);
    expect(b.hero.pos.y).toBeCloseTo(50, 1);
    b.stick(0, 0);
    b.run(1);
    expect(b.hero.st).toBe('move');
  });

  it('the body really moves no faster than the top speed, whatever it does', () => {
    // up the climbing tower by hook, the fastest pull there is
    const b = new Bot(place, course.stations.climb.inside.start);
    b.look.pitch = 0.7;
    b.run(0.3);
    let last = { ...b.hero.pos }, top = 0;
    b.pad.tap('grapple');
    b.run(2, () => { const p = b.hero.pos; top = Math.max(top, Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) / M.tick); last = { ...p }; return false; });
    b.remove();
    expect(top).toBeGreaterThan(M.zipSpeed);
    expect(top).toBeLessThanOrEqual(M.topSpeed + 1e-3);
  });

  it('a dive needs its height under the feet', async () => {
    for (const [h, dives] of [[M.diveHeight + 0.5, true], [M.diveHeight - 0.5, false]] as const) {
      const b = await drop(h + 0.05);
      b.run(1, () => b.hero.pos.y <= 50 + h);
      b.pad.tap('dodge');
      b.tick();
      expect(b.hero.st === 'dive').toBe(dives);
    }
  });

  it('the umbrella glides at its speed and sink, and pulls a dive out', async () => {
    const b = await drop(70);
    b.run(0.2);
    b.pad.tap('dodge');
    b.run(1);
    expect(b.hero.st).toBe('dive');
    b.pad.press('jump'); b.tick(); b.pad.release('jump');
    expect(b.hero.st).toBe('glide');
    b.run(2.5);
    const y0 = b.hero.pos.y, z0 = b.hero.pos.z, x0 = b.hero.pos.x;
    b.run(0.5);
    expect((y0 - b.hero.pos.y) / 0.5).toBeCloseTo(M.glideSink, 1);
    expect(Math.hypot(b.hero.pos.x - x0, b.hero.pos.z - z0) / 0.5).toBeCloseTo(M.glideSpeed, 1);
  });

  it('rising air lifts the open umbrella at the updraft metric, more than the sink', async () => {
    const p = await rig([], { updrafts: [{ x: 0, z: 0, r: 40, y0: 50, y1: 200, lift: M.updraftLift }] });
    const b = new Bot(p, { x: 0, y: 70, z: 0 });
    b.pad.press('jump'); b.run(0.4); b.pad.release('jump');
    b.run(2.5);
    expect(b.hero.st).toBe('glide');
    expect(b.hero.vel.y).toBeCloseTo(M.updraftLift, 1);
    expect(M.updraftLift).toBeGreaterThan(M.glideSink);
  });
});

it('every lane starts on open floor and the course floor is whole', () => {
  for (const s of Object.values(course.stations)) for (const l of [s.inside, s.outside]) {
    const b = new Bot(place, l.start);
    b.run(0.3);
    expect(b.hero.grounded).toBe(true);
    expect(b.hero.pos.y).toBeCloseTo(l.start.y, 1);
    b.remove();
  }
  expect(course.spawn.y).toBe(FLOOR);
});
