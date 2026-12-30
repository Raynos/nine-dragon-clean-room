import { Matrix4, type SkinnedMesh, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { ZHEN } from '../../src/duel/body';
import { RealPerson } from '../../src/film/cast';
import { AT_HATCH, c02, TAKES } from '../../src/film/scenes/c02';
import { takeWeight } from '../../src/film/take-weight';
import { collar } from '../../src/foes/clips/collar';
import { HO } from '../../src/foes/clips/crew';
import { create, type Hero } from '../../src/hero/hero';
import { CABLE_CAR } from '../../src/move/cars';
import { Score } from '../../src/scene/score';

const zero = { x: 0, y: 0, z: 0 }, base = { ...zero, yaw: 0 };
const live = { aspect: 1.6, base, hero: { pos: zero, facing: 0, vel: zero } };
const film = c02(CABLE_CAR.hx);

it.each([[0, 30], [1.65, 60], [1.79, 24]])('keeps five pads on the collar from %s s at %s fps', (start, fps) => {
  const Film = RealPerson as unknown as new(kind: 'ho' | 'zhen', body: Hero, worn: null) => RealPerson;
  const ho = new Film('ho', create(HO.params, HO.seed, 'hero', { outfit: HO.outfit }), null);
  const zhen = new Film('zhen', create(ZHEN.params, ZHEN.seed, 'hero', { outfit: ZHEN.outfit }), null);
  const score = new Score(film, { take: () => 1, length: () => 1 });
  const grab = takeWeight(ho.body, zhen.body);
  const chest = ho.body.bones[ho.body.rig.id.chest], loop = collar(ho.body);
  expect(chest.children.filter(o => o.name === 'collar')).toHaveLength(1);
  const rest = loop.centre.clone();
  const hand = zhen.body.meshes.find(m => m.name === 'skin') as SkinnedMesh;
  const { rig, bones } = zhen.body, fore = bones[rig.id.foreR], wrist = bones[rig.id.handR];
  const { skinIndex, position } = hand.geometry.attributes;
  const digits = [0, 1, 2, 3, 4].map(f => [0, 1, 2].map(i => rig.finger('R', f, i)));
  const which = Array.from({ length: position.count }, (_, i) => digits.findIndex(d => d.includes(skinIndex.getX(i))));
  let error = 0, twist = 0, stretch = 0, count = 0;
  const local = new Matrix4(), p = new Vector3(), q = new Vector3();
  const air = { x: .8, y: 0, z: -2.9 };
  let last = -1;
  for (let t = start; t < AT_HATCH; t += 1 / fps) {
    const shot = score.shotAt(t), cut = last !== shot;
    last = shot;
    ho.show(score.actor('ho', t, live), 1 / fps, air, cut);
    zhen.show(score.actor('zhen', t, live), 1 / fps, air, cut, grab(t));
    if (t < TAKES + .07) continue;
    count++;
    zhen.mesh.updateMatrixWorld();
    local.copy(chest.matrixWorld).invert().multiply(hand.matrixWorld);
    const distance = digits.map(() => Infinity);
    which.forEach((f, i) => {
      if (f < 0) return;
      hand.applyBoneTransform(i, p.fromBufferAttribute(position, i)).applyMatrix4(local).sub(loop.centre);
      if (Math.abs(p.x) < .05) distance[f] = Math.min(distance[f], Math.hypot(p.y, p.z) - .0086);
    });
    for (const gap of distance) error = Math.max(error, Math.abs(gap));
    const along = wrist.getWorldPosition(p).sub(fore.getWorldPosition(q));
    twist = Math.max(twist, q.set(0, 1, 0).transformDirection(wrist.matrixWorld).angleTo(along));
    stretch = Math.max(stretch, rest.distanceTo(loop.centre));
  }
  expect(count).toBeGreaterThan(2.5 * fps);
  expect(error).toBeLessThan(.0013);
  expect(twist).toBeLessThan(.55);
  expect(stretch).toBeGreaterThan(.05);
  expect(grab(AT_HATCH)).toBeUndefined();
  expect(loop.centre).toEqual(rest);
});
