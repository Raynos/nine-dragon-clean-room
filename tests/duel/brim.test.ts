import { readFileSync } from 'node:fs';
import { Line3, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { ZHEN } from '../../src/duel/body';
import type { HeadFile } from '../../src/faces/file';
import { HAT, sliceGeometry } from '../../src/faces/hat';
import { lookOf } from '../../src/faces/person';
import { atCollar } from '../../src/faces/worn';
import { throughBrim } from '../../src/film/brim';
import { RealPerson } from '../../src/film/cast';
import { c03, ROUND, SLICE } from '../../src/film/scenes/c03';
import { create, type Hero } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { SWORD } from '../../src/hero/jian';
import { CABLE_CAR } from '../../src/move/cars';
import { Score } from '../../src/scene/score';

const make = (name: 'zhen' | 'tao') => {
  const { params, seed, outfit } = name === 'tao' ? HIM : ZHEN;
  const Film = RealPerson as unknown as new(kind: typeof name, body: Hero, worn: null) => RealPerson;
  const p = new Film(name, create(params, seed, 'hero', { outfit }), null);
  p.drawn = true;
  return p;
};

// Register the same piece of cane Person.slice takes out of the woven hat.
// The body is in its rest pose, so the result is already in world space.
function worn(body: Hero) {
  const file = JSON.parse(readFileSync(new URL('../../src/faces/heads/ren-tao/head.json', import.meta.url), 'utf8')) as HeadFile;
  const h = lookOf('ren-tao', file).hat!, geom = sliceGeometry(HAT);
  geom.computeBoundingBox();
  const mid = geom.boundingBox!.getCenter(new Vector3());
  geom.dispose();
  return mid.applyAxisAngle(new Vector3(1, 0, 0), h.tilt).add(new Vector3(0, h.up, h.back)).add(atCollar(body, file, 1, true));
}

it('cuts the fitted hat with the last two centimetres of the steel on a level and a rocking roof', () => {
  const tao = make('tao'), zhen = make('zhen');
  const score = new Score(c03(CABLE_CAR.hx), { take: () => 1, length: () => 1 });
  const zero = { x: 0, y: 0, z: 0 }, hero = { pos: zero, vel: zero, facing: 0 };
  const head = tao.body.bones[tao.body.rig.id.head];
  const at = worn(tao.body), piece = head.worldToLocal(at.clone());
  const adjust = throughBrim(tao.body, zhen.body, at);
  const joint = zhen.body.bones[zhen.body.rig.id.handR];
  const shaft = zhen.body.sockets.gripR, long = (SWORD.blade + SWORD.guard) * zhen.body.body.s;
  const line = new Line3(), near = new Vector3();
  for (const [yaw, slope] of [[ROUND, 0], [ROUND, .035], [.83, -.035], [0, .016]]) {
    const live = { aspect: 1.6, base: { x: -7, y: 252.1, z: 69, yaw }, grade: { x: slope, z: 0 }, hero };
    let clearance = Infinity;
    for (let n = -17; n <= 17; n++) {
      const t = SLICE + n / 240;
      tao.show(score.actor('hero', t, live), 1 / 240, zero, n === -17);
      zhen.show(score.actor('zhen', t, live), 1 / 240, zero, n === -17);
      const before = joint.quaternion.clone();
      adjust(t);
      expect(before.angleTo(joint.quaternion)).toBeLessThan(.15);
      const target = head.localToWorld(piece.clone());
      shaft.getWorldPosition(line.start);
      line.end.set(0, long, 0).applyMatrix4(shaft.matrixWorld);
      line.closestPointToPoint(target, true, near);
      const gap = near.distanceTo(target);
      if (n === 0) {
        expect(gap).toBeLessThan(.002);
        expect(line.end.distanceTo(target)).toBeLessThan(.028);
        expect(line.end.distanceTo(target)).toBeGreaterThan(.01);
      }
      // With a phone showing a frame either side of the impact, one
      // of those frames should still show steel on the 31 mm chip.
      if (Math.abs(n) === 1) expect(gap).toBeLessThan(.015);
      if (Math.abs(n) >= 10) expect(gap).toBeGreaterThan(.08);
      for (const b of ['eyeL', 'eyeR'] as const) {
        const eye = tao.body.bones[tao.body.rig.id[b]].getWorldPosition(new Vector3());
        clearance = Math.min(clearance, line.closestPointToPoint(eye, true, near).distanceTo(eye));
      }
    }
    expect(clearance).toBeGreaterThan(.085);
  }
});
