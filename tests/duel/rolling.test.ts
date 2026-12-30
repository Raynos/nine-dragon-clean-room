import { type Mesh, PerspectiveCamera, Quaternion, type SkinnedMesh, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { fromCar } from '../../src/core/rides';
import { ZHEN } from '../../src/duel/body';
import { RealPerson } from '../../src/film/cast';
import { RollingPail } from '../../src/film/rolling';
import { c02 } from '../../src/film/scenes/c02';
import { create, type Hero } from '../../src/hero/hero';
import { CABLE_CAR } from '../../src/move/cars';
import { Score } from '../../src/scene/score';

const zero = { x: 0, y: 0, z: 0 }, base = { ...zero, yaw: 0 }, deck = { ...base, rot: new Quaternion() };
const live = { aspect: 1.6, base, hero: { pos: zero, facing: 0, vel: zero } };
const score = new Score(c02(CABLE_CAR.hx), { take: () => 1, length: () => 1 });

it('rolls around its own axis with the car, supported on the deck even as the lugs pass underneath', () => {
  const pail = new RollingPail(.96), p = new Vector3();
  const yaw = .67, away = { x: -95, y: 250, z: 139, yaw, rot: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw) };
  let slip = 0, gap = 0;
  for (let i = 0; i <= 60; i++) {
    const pos = { x: .7 + 1.4 * i / 60, y: 0, z: 1.65 };
    pail.roll(deck, pos);
    pail.mesh.updateMatrixWorld();
    let low = Infinity;
    for (const mesh of pail.tin.children as Mesh[]) {
      const a = mesh.geometry.attributes.position;
      for (let j = 0; j < a.count; j++) low = Math.min(low, p.fromBufferAttribute(a, j).applyMatrix4(mesh.matrixWorld).y);
    }
    gap = Math.max(gap, Math.abs(low));
    const phase = pail.tin.rotation.y;
    pail.roll(away, fromCar(away, pos));
    slip = Math.max(slip, Math.abs(pail.tin.rotation.y - phase));
  }
  expect(slip).toBeLessThan(1e-9);
  expect(gap).toBeLessThan(.0006);
  expect(pail.tin.rotation.y).toBeCloseTo(-1.4 / (.1215 * .96), 6);
});

it('takes the taper against her planted left heel, in both frames', () => {
  const Film = RealPerson as unknown as new(kind: 'zhen', body: Hero, worn: null) => RealPerson;
  const actor = new Film('zhen', create(ZHEN.params, ZHEN.seed, 'hero', { outfit: ZHEN.outfit }), null);
  const shoe = actor.body.meshes.find(m => m.name === 'gear') as SkinnedMesh;
  const { position, skinIndex } = shoe.geometry.attributes;
  const sole = Array.from({ length: position.count }, (_, i) => i).filter(i => ['footL', 'toeL'].includes(shoe.skeleton.bones[skinIndex.getX(i)].name));
  const pail = new RollingPail(.96), p = new Vector3();
  let high = 0, gap = 0, edge = 0;
  for (let i = 50; i <= 138; i++) {
    const t = i / 30;
    actor.show(score.actor('zhen', t, live), 1 / 30, zero);
    if (t < 2.45) continue;
    actor.mesh.updateMatrixWorld();
    const { pos } = score.actor('bucket', t, live);
    pail.roll(deck, pos);
    pail.mesh.updateMatrixWorld();
    for (const aspect of [1.6, 402 / 874]) {
      const q = score.lens(t, { ...live, aspect });
      const eye = new PerspectiveCamera(q.fov, aspect, .02, 1000);
      eye.position.copy(q.eye);
      eye.rotation.set(q.pitch, q.yaw, q.roll, 'YXZ');
      eye.updateMatrixWorld();
      p.set(pos.x, .12, pos.z).project(eye);
      edge = Math.max(edge, Math.abs(p.x), Math.abs(p.y));
    }
    if (t < 3.15) continue;
    let low = Infinity, distance = Infinity;
    for (const k of sole) {
      shoe.applyBoneTransform(k, p.fromBufferAttribute(position, k)).applyMatrix4(shoe.matrixWorld);
      low = Math.min(low, p.y);
      pail.tin.worldToLocal(p).divideScalar(.96);
      if (p.y < -.425 || p.y > -.175) continue;
      distance = Math.min(distance, Math.hypot(p.x, p.z) - (.1 + .14 * (p.y + .425)));
    }
    high = Math.max(high, Math.abs(low));
    gap = Math.max(gap, Math.abs(distance));
  }
  expect(high).toBeLessThan(.003);
  expect(gap).toBeLessThan(.003);
  expect(edge).toBeLessThan(.92);
});
