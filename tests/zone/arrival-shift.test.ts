import { PerspectiveCamera } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import { inFrame, notice } from '../../src/photos/notice';
import { DAY } from '../../src/zone/clock';
import type { Day } from '../../src/zone/neighbourhood/dragon-gate/day';
import { Shift, shiftAt } from '../../src/districts/dragon-gate/shift';
import { guestsIn } from '../../src/zone/people';

const dayAt = (t: number): Day => ({
  time: t, hour: t * 24 / (Math.round(DAY / 170) * 170), carry: {}, life: { read: () => null },
}) as unknown as Day;

it('the daily shift looks up at gliders and keeps the gaze available on the following turn', () => {
  const scene = {}, crew = new Shift(), stop = crew.begin(scene);
  expect([...guestsIn(scene)][0]?.arrivals).toBe(true);
  const w = crew.west[0]!;
  w.look = { x: 0, y: 258, z: 110 };
  crew.tick(dayAt(36), { x: 0, y: 258, z: 110 }, .01);
  expect(w.look).toBeNull();
  expect(w.pose).toBe('fold');
  stop();
});

it('the west customers can sit for a picture until they see trouble', () => {
  const scene = {}, crew = new Shift(), stop = crew.begin(scene);
  const [group] = guestsIn(scene);
  const customers = group!.sitters!;
  expect(customers).toEqual(crew.west);
  expect(customers).not.toContain(crew.seven);
  const woman = customers[1]!, day = dayAt(36);
  const camera = new PerspectiveCamera(40, 1, .08, 100);
  camera.position.set(-10.6, 251.6, 118.1);
  camera.lookAt(-13, 251.6, 118.1);
  camera.updateMatrixWorld();
  const fight = { time: 0, phys: { cast: () => null } } as unknown as Fight;
  function frame(id?: string) {
    crew.tick(day, camera.position, 1 / 60);
    notice(fight, camera, true, false);
    inFrame(fight)!.guests(customers, id);
    fight.time += 1 / 60;
  }
  for (let i = 0; i < 70; i++) frame();
  expect(woman.expression?.smile).toBeGreaterThan(.4);
  expect(woman.gaze?.x).toBeCloseTo(camera.position.x);
  expect(typeof woman.pose).toBe('function');
  frame(woman.who.id);
  expect(woman.gaze).toBeNull();
  expect(woman.pose).toBe('listen');
  day.thief = { x: -10.5, y: 250, z: 119 };
  frame();
  expect(woman.look).toBe(day.thief);
  expect(woman.expression).toBeNull();
  expect(woman.pose).toBe('points');
  stop();
  expect([...guestsIn(scene)]).toEqual([]);
});

it('Seven steps aside before the feet reach shoulder height and returns to her round without a jump', () => {
  const crew = new Shift();
  let most = 0, first = -1, fast = 0;
  const dt = 1 / 60;
  for (let i = 0; i <= 190; i++) {
    const t = i * dt, day = dayAt(36.64 + t), floor = shiftAt(day.hour).a;
    const h = Math.max(0, 3.65 - 2.6 * t), f = Math.max(0, 1 - t / 1.45);
    const hero = { x: -11.83 + 2.4 * f * f, y: 250.03 + h, z: 112.45 - .51 * f * f };
    crew.tick(day, hero, dt, h ? { x: -3.31 * f, y: -2.6, z: .7 * f } : undefined);
    const s = crew.seven;
    const side = s.pos.x - floor.x;
    most = Math.max(most, side);
    if (side > .12 && first < 0) first = h;
    if (i > 0) fast = Math.max(fast, Math.hypot(s.vel.x, s.vel.z));
    expect(side).toBeGreaterThanOrEqual(-.01);
    if (i === 190) expect(side).toBeCloseTo(0, 2);
  }
  expect(first).toBeGreaterThan(2.6);
  expect(most).toBeGreaterThan(.44);
  expect(fast).toBeLessThan(1.9);
});
