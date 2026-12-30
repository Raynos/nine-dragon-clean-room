import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Eyes } from '../../src/faces/eyes';
import type { HeadFile } from '../../src/faces/file';
import { create } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';

it('follows the listener across the cabin, then relaxes when the eyes wander', () => {
  const body = create({}, 71, 'npc'), face = body.anim.face;
  const st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', speak: 1 };
  const at = (z: number) => {
    for (let i = 0; i < 30; i++) body.update(1 / 60, { ...st, lookAt: { x: 0, y: 1.55, z } });
    return face.focus;
  };
  expect(at(.9)).toBeGreaterThan(.9);
  expect(at(4)).toBeCloseTo(.25, 1);
  body.update(1 / 60, { ...st, lookAt: null });
  expect(face.focus).toBe(0);
});

it.each(['officer', 'ho'])('both %s eyes meet the same point, even on a taller body', who => {
  const file = JSON.parse(readFileSync(new URL('../../src/faces/heads/' + who + '/head.json', import.meta.url), 'utf8')) as HeadFile;
  const eyes = new Eyes(file, 'far'), size = 1.09;
  eyes.focus(.19, 0, 1 / .75, size);
  for (const eye of eyes.group.children) {
    const axis = new Vector3(0, 0, 1).applyQuaternion(eye.quaternion);
    expect(eye.position.x * size + .75 * axis.x / axis.z).toBeCloseTo(0, 5);
    expect(axis.y).toBeCloseTo(Math.sin(.19), 5);
  }
  eyes.focus(0, 0, 100, size);
  expect(eyes.group.children[0]!.rotation.y).toBeCloseTo(-.062, 5);
});
