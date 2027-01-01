import { Quaternion, type SkinnedMesh, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { HAT, sliceGeometry } from '../../src/faces/hat';
import { RealPerson } from '../../src/film/cast';
import { Keepsake } from '../../src/film/keepsake';
import { C03, PICKS, ROUND, T3 } from '../../src/film/scenes/c03';
import { HO, lidOf } from '../../src/foes/clips/crew';
import { create, type Hero } from '../../src/hero/hero';
import { Score } from '../../src/scene/score';
import { edges } from '../../src/scene/shot';

it('settles on the tilted roof and lifts with both pads, never passing through the deck or behind the rail', () => {
  const Film = RealPerson as unknown as new(kind: 'ho', body: Hero, worn: null) => RealPerson;
  const ho = new Film('ho', create(HO.params, HO.seed, 'hero', { outfit: HO.outfit }), null);
  ho.drawn = true;
  const { rig, bones, meshes } = ho.body, grip = new Keepsake(ho.body);
  const score = new Score(C03, { take: () => 1, length: () => 1 });
  const zero = { x: 0, y: 0, z: 0 }, hero = { pos: zero, facing: 0, vel: zero };
  const wrist = bones[rig.id.handL], fore = bones[rig.id.foreL];
  const skin = meshes.find(m => m.name === 'skin') as SkinnedMesh;
  const { skinIndex, position } = skin.geometry.attributes;
  const fingers = Array.from({ length: 5 }, (_, f) => [0, 1, 2].map(j => rig.finger('L', f, j)));
  const sites = Array.from({ length: position.count }, (_, i) => fingers.findIndex(ns => ns.includes(skinIndex.getX(i))));
  const chip = sliceGeometry(HAT);
  chip.computeBoundingBox();
  const middle = chip.boundingBox!.getCenter(new Vector3()), raw = chip.attributes.position;
  const verts = Array.from({ length: raw.count }, (_, i) => new Vector3().fromBufferAttribute(raw, i).sub(middle));
  const up = new Vector3(0, 1, 0), roll = new Vector3(0, 0, 1);
  const p = new Vector3(), q = new Vector3();
  for (const angle of [0, -.035, .035]) {
    const rot = new Quaternion().setFromAxisAngle(roll, angle);
    const normal = up.clone().applyQuaternion(rot);
    const live = { aspect: 1.6, hero, base: { ...zero, yaw: ROUND }, grade: { x: Math.tan(angle), z: 0 } };
    let gaze = 0, held = 0, lowest = 1, snap = 0, pad = 0, floor = 1, bend = 0;
    const previous = new Vector3();
    for (let i = -34; i <= 33; i++) {
      const t = PICKS + i / 30, a = score.actor('ho', t, live);
      const pose = grip.reach(t, a.pos, { rot });
      ho.show(a, 1 / 30, zero, i === -34 || score.shotAt(t) !== score.shotAt(t - 1 / 30), pose);
      ho.mesh.updateMatrixWorld();
      grip.follow(t);
      const { centre, turn } = grip;
      if (i >= -15 && i <= 1) snap = Math.max(snap, centre.distanceTo(previous));
      previous.copy(centre);
      if (i % 2) continue;
      const shape = verts.map(v => v.clone().applyQuaternion(turn).add(centre));
      for (const v of shape) lowest = Math.min(lowest, normal.dot(v));
      const near = [Infinity, Infinity];
      for (const [index, digit] of sites.entries()) {
        if (digit < 0) continue;
        skin.getVertexPosition(index, p).applyMatrix4(skin.matrixWorld);
        floor = Math.min(floor, normal.dot(p));
        if (i < 0 || digit >= 2 || p.distanceToSquared(centre) > .0012) continue;
        for (const v of shape) near[digit] = Math.min(near[digit], v.distanceToSquared(p));
      }
      if (i >= 0) { held++; pad = Math.max(pad, Math.sqrt(Math.max(...near))); }
      bend = Math.max(bend, p.set(0, 1, 0).transformDirection(wrist.matrixWorld)
        .angleTo(wrist.getWorldPosition(q).sub(new Vector3().setFromMatrixPosition(fore.matrixWorld))));
      if (i >= 22) {
        const face = ho.body.anim.face, head = bones[rig.id.head], q = head.getWorldQuaternion(new Quaternion()).invert();
        const from = bones[rig.id.eyeL].getWorldPosition(new Vector3()).lerp(bones[rig.id.eyeR].getWorldPosition(p), .5);
        const at = centre.clone().sub(from).applyQuaternion(q);
        const yaw = Math.atan2(at.x, at.z), pitch = -Math.atan2(at.y, Math.hypot(at.x, at.z));
        gaze = Math.max(gaze, Math.abs(yaw - face.eyeYaw), Math.abs(pitch - face.eyePitch));
        const view = score.lens(t, live);
        const lip = lidOf(ho.body)!.localToWorld(new Vector3(0, 0, .15));
        expect(edges(view, { at: from, r: .01 }, live.aspect).high)
          .toBeLessThan(edges(view, { at: lip, r: .01 }, live.aspect).low);
      }
      for (const aspect of [1.6, 402 / 874]) {
        const lens = score.lens(t, { ...live, aspect });
        const edge = edges(lens, { at: centre, r: .016 }, aspect);
        expect(Math.abs(lens.eye.x)).toBeLessThan(2.4);
        expect(Math.abs(lens.eye.z)).toBeLessThan(7.2);
        expect(Math.max(edge.right, -edge.left, edge.high, -edge.low), `at ${t}, ${aspect}`).toBeLessThan(1);
      }
    }
    expect(gaze).toBeLessThan(.11);
    expect(held).toBeGreaterThan(10);
    expect(snap).toBeLessThan(.001);
    expect(pad).toBeLessThan(.002);
    expect(floor).toBeGreaterThan(-.001);
    expect(lowest).toBeGreaterThan(-.001);
    expect(lowest).toBeLessThan(.003);
    expect(bend).toBeLessThan(1.01);
    expect(grip.centre.y).toBeGreaterThan(.86);
    expect(grip.reach(T3.ho - .01, zero, { rot })).toBeUndefined();
  }
  chip.dispose();
});
