import { expect, it } from 'vitest';
import { followLight, onShow, showIn } from '../../src/zone/neighbourhood/dragon-gate/show';
import type { Live } from '../../src/crowd/view';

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
