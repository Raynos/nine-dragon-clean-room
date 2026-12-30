import { expect, it } from 'vitest';
import { followLight, onShow, showIn, followWishes } from '../../src/zone/neighbourhood/dragon-gate/show';
import type { Live } from '../../src/crowd/view';
import { lookout } from '../../src/actors/camera-lookout';
import { finds } from '../../src/districts/dragon-gate/finds';

const lamp = { x: -4.6, y: 253.8, z: 113 };
const passer = (): Live => ({
  who: { seed: 22 }, facing: Math.PI * .5, pos: { x: -10, y: 250, z: 114 },
  vel: { x: 0, y: 0, z: 0 }, doing: 'stand', look: null, stare: 0, holds: [], job: null,
}) as unknown as Live;

it('notices a passing lantern within the field of view while preserving stronger reactions', () => {
  const a = passer();
  followLight(a, lamp);
  expect(a.look).toBe(lamp);
  expect(a.stare).toBeGreaterThan(.5);
  const watch = (q: Partial<Live>) => {
    const p = Object.assign(passer(), q);
    followLight(p, lamp);
    return p;
  };
  expect(watch({ facing: -Math.PI / 2 }).look).toBe(null);
  expect(watch({ doing: 'hide' }).look).toBe(null);
  expect(watch({ doing: 'run' }).look).toBe(null);
  expect(watch({ look: a.pos }).look).toBe(a.pos);
  expect(watch({ pos: { ...a.pos, y: 267 } }).look).toBe(null);
  expect(watch({ holds: ['bowl'] }).look).toBe(null);
  const walker = watch({ doing: 'walk', vel: { x: .88, y: 0, z: .4 } });
  expect(walker.look).toBe(lamp);
  expect(walker.stare).toBe(0);
});

it('uses only the show in this scene and survives disposal of a replaced district', () => {
  const scene = {}, other = {};
  const old = onShow(scene, { lamp: { ...lamp } });
  expect(showIn(other)).toBeUndefined();
  const now = onShow(scene, { lamp });
  old();
  expect(showIn(scene)?.lamp).toBe(lamp);
  now();
  expect(showIn(scene)).toBeUndefined();
});

it('keeps the five-second reward and skip for the view from the end of the telescope', () => {
  const v = finds.views.find(v => v.id === 'opening')!;
  const at = v.on!.at;
  const film = lookout(v, at, followWishes);
  const start = film.lens!(0)!;
  expect(start.eye.x).toBeGreaterThan(-9.3);
  expect(start.eye.y).toBeGreaterThan(251.2);
  expect(start.look.pitch).toBeLessThan(-.55);
  let previous = start.look;
  for (let i = 1; i <= 200; i++) {
    const shot = film.lens!(.025)!;
    expect(Math.abs(shot.look.yaw - previous.yaw)).toBeLessThan(.012);
    expect(Math.abs(shot.look.pitch - previous.pitch)).toBeLessThan(.018);
    expect(film.tick(.025)).toBe(i === 200 ? 'done' : 'on');
    previous = shot.look;
  }
  expect(previous.pitch).toBeGreaterThan(.21);
  const skip = lookout(v, at, followWishes);
  skip.skip!();
  expect(skip.tick(.01)).toBe('done');
});
