import { type Mesh, type SkinnedMesh, Matrix4, Ray, Triangle, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { smooth } from '../../src/core/rng';
import { ZHEN } from '../../src/duel/body';
import { RealPerson } from '../../src/film/cast';
import { AT_HATCH, C02, STRAIGHT } from '../../src/film/scenes/c02';
import { straighten } from '../../src/film/straighten';
import { HO, lidOf } from '../../src/foes/clips/crew';
import { create, type Hero } from '../../src/hero/hero';
import { Score } from '../../src/scene/score';

const make = (name: 'zhen' | 'ho') => {
  const { params, seed, outfit } = name === 'ho' ? HO : ZHEN;
  const Film = RealPerson as unknown as new(kind: typeof name, body: Hero, worn: null) => RealPerson;
  return new Film(name, create(params, seed, 'hero', { outfit }), null);
};

it('puts two pads under the brim and the thumb against the fold through the whole turn', () => {
  const ho = make('ho'), zhen = make('zhen'), fit = straighten(ho.body, zhen.body);
  const score = new Score(C02, { take: () => 1, length: () => 1 });
  const zero = { x: 0, y: 0, z: 0 }, live = { aspect: 1.6, base: { ...zero, yaw: 0 }, hero: { pos: zero, facing: 0, vel: zero } };
  const lid = lidOf(ho.body)!, shell = (lid.children[0] as Mesh).geometry;
  const part = (i: number) => new Vector3().fromBufferAttribute(shell.attributes.position, shell.index!.getX(i));
  const triangles: Triangle[] = [];
  for (let i = 0; i < shell.index!.count; i += 3) {
    const a = part(i);
    if (a.y < .025 && a.z > .07) triangles.push(new Triangle(a, part(i + 1), part(i + 2)));
  }
  const { rig, bones } = zhen.body, wrist = bones[rig.id.handR], fore = bones[rig.id.foreR];
  const skin = zhen.body.meshes.find(m => m.name === 'skin') as SkinnedMesh;
  const { skinIndex, position } = skin.geometry.attributes;
  const digits = [0, 1, 2].map(f => [0, 1, 2].map(k => rig.finger('R', f, k)));
  const pad = Array.from({ length: position.count }, (_, i) => digits.findIndex(ids => ids.includes(skinIndex.getX(i))));
  const p = new Vector3(), q = new Vector3();
  let bend = 0, most = 0, checks = 0, clear = Infinity;
  for (let i = -22; i < 33; i++) {
    const t = STRAIGHT + i / 30;
    ho.askew = 1 - smooth(STRAIGHT, STRAIGHT + .3, t);
    ho.show(score.actor('ho', t, live), 1 / 30, zero);
    zhen.show(score.actor('zhen', t, live), 1 / 30, zero, false, fit(t));
    zhen.mesh.updateMatrixWorld();
    const up = new Vector3(0, 1, 0).transformDirection(wrist.matrixWorld);
    bend = Math.max(bend, up.angleTo(wrist.getWorldPosition(p).sub(fore.getWorldPosition(q))));
    if (i < 0 || i > 10 || i % 2) continue;
    for (const aspect of [1.6, 402 / 874]) {
      const lens = new Vector3().copy(score.lens(t, { ...live, aspect }).eye);
      const shoulder = bones[rig.id.armR].getWorldPosition(new Vector3());
      const elbow = fore.getWorldPosition(new Vector3()), hand = wrist.getWorldPosition(new Vector3());
      for (const eye of [rig.id.eyeL, rig.id.eyeR]) {
        const ray = new Ray(lens, bones[eye].getWorldPosition(p).sub(lens).normalize());
        clear = Math.min(clear, ray.distanceSqToSegment(shoulder, elbow), ray.distanceSqToSegment(elbow, hand));
      }
    }
    const local = new Matrix4().copy(lid.matrixWorld).invert().multiply(skin.matrixWorld);
    const gap = digits.map(() => Infinity);
    pad.forEach((f, v) => {
      if (f < 0) return;
      skin.applyBoneTransform(v, p.fromBufferAttribute(position, v)).applyMatrix4(local);
      if (p.z > .22 || Math.abs(p.y) > .04) return;
      for (const triangle of triangles) {
        triangle.closestPointToPoint(p, q);
        gap[f] = Math.min(gap[f], p.distanceTo(q));
      }
    });
    most = Math.max(most, ...gap);
    checks++;
  }
  expect(checks).toBe(6);
  expect(most).toBeLessThan(.0014);
  expect(bend).toBeLessThan(1.12);
  expect(Math.sqrt(clear)).toBeGreaterThan(.105);
  expect(fit(STRAIGHT + 1.1)).toBeUndefined();
});

it('lets the wrist trail the reach at normal speed and on a late cut', () => {
  const ho = make('ho'), zhen = make('zhen'), fit = straighten(ho.body, zhen.body);
  const score = new Score(C02, { take: () => 1, length: () => 1 });
  const zero = { x: 0, y: 0, z: 0 }, live = { aspect: 1.6, base: { ...zero, yaw: 0 }, hero: { pos: zero, facing: 0, vel: zero } };
  const { rig, bones } = zhen.body;
  const wrist = bones[rig.id.handR], fore = bones[rig.id.foreR];
  for (const [fps, start] of [[24, AT_HATCH], [60, AT_HATCH], [30, STRAIGHT - 1]]) {
    let bend = 0;
    for (let i = 0; start + i / fps < STRAIGHT + .8; ++i) {
      const t = start + i / fps;
      ho.askew = 1 - smooth(STRAIGHT, STRAIGHT + .3, t);
      ho.show(score.actor('ho', t, live), 1 / fps, zero, i === 0);
      zhen.show(score.actor('zhen', t, live), 1 / fps, zero, i === 0, fit(t));
      if (t < STRAIGHT - .53 || t > STRAIGHT - .22 && t < STRAIGHT + .51) continue;
      const along = wrist.getWorldPosition(new Vector3()).sub(fore.getWorldPosition(new Vector3()));
      const fingers = new Vector3(0, 1, 0).transformDirection(wrist.matrixWorld);
      bend = Math.max(bend, along.angleTo(fingers));
    }
    expect(bend).toBeLessThan(1.02);
  }
});

it('braces all five pads on the front of the carrier while his knees go', () => {
  const ho = make('ho'), zhen = make('zhen'), fit = straighten(ho.body, zhen.body);
  const score = new Score(C02, { take: () => 1, length: () => 1 });
  const zero = { x: 0, y: 0, z: 0 }, live = { aspect: 1.6, base: { ...zero, yaw: 0 }, hero: { pos: zero, facing: 0, vel: zero } };
  const plate = ho.body.meshes.find(m => m.name === 'gear') as SkinnedMesh;
  const chest = ho.body.bones[ho.body.rig.id.chest];
  const skin = zhen.body.meshes.find(m => m.name === 'skin') as SkinnedMesh;
  const { skinIndex, position } = skin.geometry.attributes;
  const digits = [0, 1, 2, 3, 4].map(f => [0, 1, 2].map(i => zhen.body.rig.finger('R', f, i)));
  const which = Array.from({ length: position.count }, (_, i) => digits.findIndex(ids => ids.includes(skinIndex.getX(i))));
  const face = plate.geometry.attributes.position, index = plate.geometry.index!;
  const points = Array.from({ length: face.count }, () => new Vector3());
  const p = new Vector3(), q = new Vector3();
  let most = 0;
  for (let i = 0; i <= 27; i++) {
    const t = AT_HATCH + i / 30;
    ho.show(score.actor('ho', t, live), 1 / 30, zero);
    zhen.show(score.actor('zhen', t, live), 1 / 30, zero, false, fit(t));
    if (i % 9) continue;
    zhen.mesh.updateMatrixWorld();
    const local = new Matrix4().copy(chest.matrixWorld).invert();
    const carrier = local.clone().multiply(plate.matrixWorld);
    const hand = local.multiply(skin.matrixWorld);
    points.forEach((v, j) => plate.applyBoneTransform(j, v.fromBufferAttribute(face, j)).applyMatrix4(carrier));
    const front: Triangle[] = [];
    for (let j = 0; j < index.count; j += 3) {
      const a = points[index.getX(j)], b = points[index.getX(j + 1)], c = points[index.getX(j + 2)];
      if (Math.max(a.z, b.z, c.z) > .065 && Math.max(a.y, b.y, c.y) > .073 && Math.min(a.x, b.x, c.x) < .158 && Math.max(a.x, b.x, c.x) > 0)
        front.push(new Triangle(a, b, c));
    }
    const gap = digits.map(() => Infinity);
    which.forEach((f, j) => {
      if (f < 0) return;
      skin.applyBoneTransform(j, p.fromBufferAttribute(position, j)).applyMatrix4(hand);
      for (const triangle of front) {
        triangle.closestPointToPoint(p, q);
        gap[f] = Math.min(gap[f], p.distanceTo(q));
      }
    });
    most = Math.max(most, ...gap);
  }
  expect(most).toBeLessThan(.0015);
});
