import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { ZHEN } from '../../src/duel/body';
import { rescueLight } from '../../src/film/rescue-light';
import { AT_HATCH, C02, STRAIGHT, TAKES, TURNS } from '../../src/film/scenes/c02';
import { HO } from '../../src/foes/clips/crew';
import { create } from '../../src/hero/hero';
import { Score } from '../../src/scene/score';
import { keyAt } from '../../src/zone/city/key-light';

it('takes the return light with the car through the cut to the hatch', () => {
  const a = create(HO.params, HO.seed, 'hero', { outfit: HO.outfit });
  const b = create(ZHEN.params, ZHEN.seed, 'hero', { outfit: ZHEN.outfit });
  const at = new Vector3(-7, 252, 24);
  const bounce = rescueLight({ point: (x, z) => new Vector3(x, 0, z).add(at) }, a, b);
  const to = new Vector3(1.2, .3, 4);
  for (const t of [TAKES, AT_HATCH + .3, TURNS + .3]) {
    const end = t >= AT_HATCH;
    a.group.position.copy(at).add(new Vector3(end ? .62 : 2.46, 0, end ? -4.6 : 2.5));
    b.group.position.copy(at).add(new Vector3(end ? 1.05 : 2.19, 0, end ? -4.11 : 2.2));
    const source = () => {
      const { eye, faces, up } = bounce(t);
      const p = new Vector3(...keyAt(eye, faces, up));
      expect(faces).toHaveLength(end && t < TURNS ? 2 : 1);
      for (const f of faces) {
        const d = p.distanceTo(f);
        expect(d).toBeGreaterThan(.7);
        expect(d).toBeLessThan(1.9);
      }
      return p;
    };
    const start = source();
    at.add(to); a.group.position.add(to); b.group.position.add(to);
    expect(source().sub(to).distanceTo(start)).toBeLessThan(1e-6);
  }
});

it('lets Ho flinch at the grab and the brim while the officer looks after him', () => {
  const score = new Score(C02, { take: () => 1, length: () => 1 });
  const zero = { x: 0, y: 0, z: 0 };
  const live = { aspect: 1.6, base: { ...zero, yaw: 0 }, hero: { pos: zero, vel: zero, facing: 0 } };
  const face = (t: number, role = 'ho') => score.actor(role, t, live).face;
  expect(face(TAKES).shut).toBeGreaterThan(.75);
  expect(face(TAKES + .28).shut).toBeUndefined();
  expect(face(AT_HATCH + .35).jaw).toBeGreaterThan(.2);
  expect(face(STRAIGHT).shut).toBeGreaterThan(.65);
  expect(face(STRAIGHT + .15).shut).toBeUndefined();
  expect(face(STRAIGHT, 'zhen').smileL).toBeGreaterThan(.1);
  expect(face(TURNS + 1, 'zhen').smile).toBeUndefined();
});
