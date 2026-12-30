import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { HO, lidOn } from '../../src/foes/clips/crew';
import { firstWeek } from '../../src/foes/clips/first-week';
import { create } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import { WetClothes } from '../../src/look/light/wet-clothes';
import { workwear } from '../../src/look/light/workwear';
import { speaksHere } from '../../src/one/speaking';
import type { Said } from '../../src/talk/talk';

it('checks the edge during his answer, wets his uniform and reuses one actor on a retry', async () => {
  const scene = new Scene(), young = create(HO.params, HO.seed, 'npc', { outfit: HO.outfit });
  const lid = lidOn(young), rain = { now: 1, dry: () => false };
  new WetClothes(scene, rain);
  const week = { voice: 'm1/ho.week', who: 'ho', text: "I can't. It's my first week." } as Said;
  let speaking = false;
  speaksHere(scene, () => speaking ? week : null, null);
  const game = { scene, sound() {}, get saying() { return speaking ? week.voice : null; } } as unknown as Game;
  const run = firstWeek(young);
  await run.ready;
  run.enter(game, week.voice);
  const kit = workwear(lid.children[0])!;
  const st: HeroState = {
    pos: { x: 1, y: 0, z: 0 }, facing: 0, grounded: true,
    vel: { x: 0, y: 0, z: 0 }, mode: 'move', lookAt: { x: 1, y: 1.52, z: 3 },
  };
  const eyes = young.anim.face;
  let glance = 0, jaw = 0;
  for (let step = 0; step < 110; step++) {
    speaking = step >= 23;
    young.update(1 / 30, st);
    if (step === 22) {
      expect(kit.shell).toBeGreaterThan(.6);
      expect(kit.coat.value).toBeLessThan(.25);
      expect(eyes.cur.browSad).toBeGreaterThan(.2);
      expect(eyes.jaw).toBeLessThan(.04);
    }
    if (!speaking) continue;
    glance = Math.max(glance, eyes.eyePitch);
    jaw = Math.max(jaw, eyes.jaw);
  }
  expect(eyes.cur.browSad).toBeGreaterThan(.6);
  expect(glance - eyes.eyePitch).toBeGreaterThan(.18);
  expect(jaw).toBeGreaterThan(.057);
  expect(st.gaze).toBeUndefined();
  expect(st.face).toBeUndefined();
  expect(st.speak).toBeUndefined();
  expect(kit.coat.value).toBeGreaterThan(.5);
  const wet = kit.shell;
  rain.now = 0;
  for (let i = 0; i < 30; i++) young.update(1 / 30, st);
  expect(kit.shell).toBeLessThan(wet);
  expect(kit.shell).toBeGreaterThan(wet * .93);
  const again = firstWeek(young);
  expect(again).toBe(run);
  // A retry reuses the actor. If the scene is still finishing the
  // previous take's line, wait for the one the new entrance asked for.
  speaking = true;
  again.enter(game, 'alternate/ho.week');
  for (let i = 0; i < 30; i++) young.update(1 / 30, st);
  expect(eyes.cur.browSad).toBeLessThan(.4);
  expect(young.sockets.gripL.children.filter(o => o.userData.level)).toHaveLength(1);
});
