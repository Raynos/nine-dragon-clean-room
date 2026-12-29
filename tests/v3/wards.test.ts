import { afterEach, expect, it } from 'vitest';
import { EVERY, STREET } from '../../src/kit/breath';
import { caption, darkWard, exhale, glowAt, steadyLight, switches, Winder } from '../../src/zone/neighbourhood/white-wards/breath';

afterEach(() => steadyLight());

it('holds the tubes steady and leaves the shared click and mechanical breath alone', () => {
  const clock = STREET.t;
  steadyLight(true);
  expect(glowAt(0)).toBe(glowAt(1));
  expect(caption(0)).toContain('Click');
  expect(caption(EVERY / 4)).toContain('out');
  expect(caption(EVERY * .75)).toContain('in');
  steadyLight(false);
  expect([glowAt(0), glowAt(1)]).toEqual([0, 1]);
  expect(STREET.t).toBe(clock);
});

it('retains the live M14 switches and retires only the matching scene', () => {
  const scene = {}, off = new Set<string>();
  const leave = switches(scene, off);
  expect(darkWard(scene)).toBe(false);
  off.add('wards-cold');
  expect(darkWard(scene)).toBe(true);
  const after = switches(scene, new Set(['wards-eye']));
  off.clear(); leave();
  expect(darkWard(scene)).toBe(true);
  after();
  expect(darkWard(scene)).toBe(false);
});

it('winds from any breath without requiring a quick press and can pause halfway', () => {
  for (let start = 0; start < EVERY; start += .04) {
    const w = new Winder();
    for (let i = 0; i < 73; i++) {
      const t = (start + i / 30) % EVERY, old = w.pull;
      w.tick(1 / 30, true, t);
      if (!exhale(t)) expect(w.pull).toBe(old);
    }
    expect(w.pull).toBe(1);
  }
  const w = new Winder();
  w.tick(.44, true, 0);
  w.tick(5, false, 0);
  expect(w.pull).toBe(.5);
});
