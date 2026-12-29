import { Group, PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { MID, SCREEN } from '../../src/districts/sunken-court/plan';
import { mallet, reflection, taps } from '../../src/zone/neighbourhood/new-tower/sound';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('only the six glass panes facing the steps return a tap', () => {
  const ear = { x: 60.3, y: 251.9, z: 143.3 };
  const { at, delay } = reflection(ear)!;
  expect(at.z).toBeCloseTo(SCREEN.z - .012);
  expect(Math.abs(at.x - MID)).toBeLessThan(SCREEN.wide / 2);
  expect(at.y).toBeGreaterThan(SCREEN.from);
  expect((at.x - mallet.x) / (at.z - mallet.z)).toBeCloseTo((ear.x - at.x) / (at.z - ear.z));
  expect(delay).toBeGreaterThan(.052);
  expect(delay).toBeLessThan(.094);
  for (const miss of [{ ...ear, x: 77 }, { ...ear, y: 300 }, { ...ear, z: 161 }])
    expect(reflection(miss)).toBeUndefined();
  const seam = MID + SCREEN.wide / 6;
  expect(reflection({ ...ear, x: 2 * seam - mallet.x, z: mallet.z })).toBeUndefined();
});

test('three taps, three returns, no duplicate on a second draw or after leaving', () => {
  const visit = new SaveShelf('red-door').visit(), camera = new PerspectiveCamera();
  camera.position.set(60.3, 251.9, 143.3);
  const { clock } = visit.city;
  clock.tick(clock.until(12));
  clock.tick(12 - clock.now % 12);
  const sounds: number[] = [];
  const game = { scene: new Group(), camera, sound(_: string, at: typeof mallet) { sounds.push(at.z); } };
  const o = { visit, game, near: () => true, calm: true } as unknown as Zone;
  const street = new Scenery(o, streetLife(visit));
  let working = true;
  taps(street, () => working);
  function cycle() {
    for (let i = 0; i < 600; i++) {
      clock.tick(.02); street.draw(); street.draw();
    }
  }
  cycle();
  const hit = [mallet.z, SCREEN.z - .012];
  expect(sounds).toEqual([...hit, ...hit, ...hit]);
  working = false;
  cycle();
  working = true;
  clock.tick(clock.until(21.01));
  cycle();
  street.end();
  clock.tick(clock.until(13));
  cycle();
  expect(sounds).toHaveLength(6);
});
