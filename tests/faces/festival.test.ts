import { Group, Mesh } from 'three/webgpu';
import { expect, it } from 'vitest';
import { festivalAt } from '../../src/faces/festival';
import { ClothLight } from '../../src/hero/cloth-light';

it('shares a body’s incident paper, shell and pupil response across the eye, hair and both sizes of skin', () => {
  const scene = {}, body = new Group(), play = new Group(), fine = new Group();
  const skin = new Mesh(), hair = new Mesh(), eye = new Mesh(), closer = new Mesh();
  body.add(play, fine); play.position.y = fine.position.y = 1.6;
  play.add(skin, hair, new Group().add(new Group().add(eye))); fine.add(closer);
  for (const o of [skin, hair, eye]) o.userData.face = { group: play };
  closer.userData.face = { group: fine };
  const at = { x: 1, y: 250, z: 114 }, paper = { x: 2, y: 251.5, z: 115, size: 1, heat: 1 };
  const shell = { x: 1, y: 270, z: 151, power: 1, tint: [.08, .32, 1] as const };
  body.position.copy(at); body.updateMatrixWorld();
  let rays = 0;
  const field = new ClothLight(scene, { cast() { ++rays; return null; } });
  const from = (object: Mesh) => festivalAt({ scene, object });
  field.draw(.01, at, [], [paper], [shell]);
  rays = 0;
  const seen = from(skin);
  expect(seen.axis.y).toBeCloseTo(0);
  expect(seen.light.x).toBeGreaterThan(1);
  expect(seen.burst.z).toBeGreaterThan(4);
  expect(seen.axis.w).toBe(0);
  for (const o of [eye, hair, closer]) expect(from(o)).toBe(seen);
  expect(rays).toBe(2);
  for (let i = 0; i < 45; i++) { field.draw(.01, at, [], []); from(eye); }
  expect(from(closer).axis.w).toBeGreaterThan(.28);
  expect(from(closer).burst.z).toBe(0);
  field.cover(); expect(from(eye).axis.w).toBe(0);
  field.end(); expect(from(eye).light.x).toBe(0);
});
