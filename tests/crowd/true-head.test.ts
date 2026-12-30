import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { Body, Bones } from '../../src/crowd/body';
import { make, wanted } from '../../src/crowd/cut';
import { TrueHead } from '../../src/crowd/true-head';
import { Person } from '../../src/faces/person';
import { MORPHS } from '../../src/hero/head';

it('keeps a passenger’s smile, lifted brow and near focus when fitted with a finished face', async () => {
  const o = { ...wanted(1), figure: undefined };
  const body = new Body(o, await make(o), new Bones(64, 1), 0, new THREE.Texture(), new THREE.MeshBasicMaterial());
  const moves: Record<string, number>[] = [], focus = vi.fn();
  const one = {
    group: new THREE.Group(), trunk: new THREE.Bone(), skull: new THREE.Bone(), up: .03,
    head: { file: { eyes: [[30, 0, 0], [-30, 0, 0]] } }, eyes: { focus, look: vi.fn() },
    face: { tint: new THREE.Color() }, today: { sun: { value: 0 }, dirt: { value: 0 } },
    settle() {}, step() {}, set(frame: Record<string, number>) { moves.push({ ...frame }); },
  };
  const sizes = vi.spyOn(Person, 'sizes').mockResolvedValue([one as unknown as Person]);
  const head = await TrueHead.on(body, 'porter'); sizes.mockRestore();
  const { face } = body.anim;
  face.eyePitch = .08; face.eyeYaw = -.04; face.focus = 2; face.lid = .48;
  face.weights[MORPHS.indexOf('smileL')] = 1;
  face.weights[MORPHS.indexOf('browInnerUp')] = .5;
  head!.follow(1 / 60);
  expect(moves.at(-1)?.mouthSmileLeft).toBeCloseTo(.8);
  expect(moves.at(-1)?.browInnerUp).toBeCloseTo(.5);
  expect(moves.at(-1)?.eyeBlinkLeft).toBeCloseTo(.5);
  expect(focus).toHaveBeenLastCalledWith(-.05, -.04, 2, 1);
  face.weights.fill(0); head!.follow(1 / 60);
  expect(moves.at(-1)).toMatchObject({ mouthSmileLeft: 0, browInnerUp: 0 });
});
