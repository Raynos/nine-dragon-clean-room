import { Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { ZHEN } from '../../src/duel/body';
import { defeatLight, answers } from '../../src/film/defeat-light';
import { C03, SLICE, PICKS, ROUND, T3 } from '../../src/film/scenes/c03';
import { HO } from '../../src/foes/clips/crew';
import { HIM } from '../../src/hero/him';
import { create } from '../../src/hero/hero';
import { speaksHere } from '../../src/one/speaking';
import { Score } from '../../src/scene/score';
import { keyAt } from '../../src/zone/city/key-light';

const score = new Score(C03, { take: () => 1, length: () => 1.8 });
const zero = { x: 0, y: 0, z: 0 };
const live = { aspect: 1.6, base: { ...zero, yaw: ROUND }, hero: { pos: zero, vel: zero, facing: 0 } };

it('takes the return light with the moving car, under the brim, off the falling man and back at the hatch', () => {
  const [tao, zhen, ho] = [HIM, ZHEN, HO].map(p => create(p.params, p.seed, 'hero', { outfit: p.outfit }));
  const at = new Vector3(-73, 258.01, 193), onward = new Vector3(.9, -.8, -33);
  const bounce = defeatLight({ point: (x, z) => new Vector3(x, 0, z).add(at) }, tao, zhen, ho);
  for (const t of [0, SLICE, T3.point, T3.words + .3, T3.ask, T3.boot, PICKS]) {
    const source = () => {
      for (const [p, who] of [[tao, 'hero'], [zhen, 'zhen'], [ho, 'ho']] as const) {
        p.group.position.copy(score.actor(who, t, live).pos).add(at);
      }
      const { eye, faces, up, much } = bounce(t)!;
      const key = new Vector3(...keyAt(eye, faces, up));
      expect(much).toBeGreaterThan(.2);
      for (const q of faces) {
        expect(key.distanceTo(q)).toBeGreaterThan(.5);
        expect(key.distanceTo(q)).toBeLessThan(2.24);
      }
      if (t === SLICE) {
        expect(key.y - faces[0].y).toBeLessThan(.08);
        expect(key.x - faces[0].x).toBeGreaterThan(.5);
      }
      if (t > T3.words && t < T3.down) expect(key.x - faces[0].x).toBeLessThan(-.5);
      return key;
    };
    const start = source(); at.add(onward);
    expect(source().sub(onward).distanceTo(start)).toBeLessThan(1e-5);
  }
  expect(bounce(T3.fall + 1)).toBeNull();
  expect(bounce(T3.black)).toBeNull();
});

it('blinks into the cut, opens on the straw and firms up at the answer', () => {
  const face = (t: number, who = 'hero') => score.actor(who, t, live).face;
  expect(face(SLICE).shut).toBeGreaterThan(.75);
  expect(face(SLICE + .24).shut).toBeUndefined();
  expect(face(SLICE + .24).wideEyes).toBeGreaterThan(.3);
  expect(face(T3.ask).press).toBeGreaterThan(.3);
  expect(face(T3.cut, 'zhen').browDown).toBeGreaterThan(.3);
  expect(face(PICKS, 'ho').browSad).toBeGreaterThan(.3);
  const gaze = (t: number) => score.actor('zhen', T3.words + t, live).lookAt!;
  expect(gaze(.83).y).toBeGreaterThan(1);
  expect(gaze(2.26).y).toBeLessThan(.1);
  expect(gaze(3.56).y).toBeGreaterThan(1);
});

it('times the lips to the actual take, past a short caption and back to silence before the question', () => {
  const place = new Scene(), speak = answers(place);
  let take = '', shut = false;
  speaksHere(place, () => null, { mouth(id, f) { take = id; f.press = shut ? 1 : 0; f.jaw = shut ? 0 : .7; return .63; } });
  const posed = (t: number) => {
    const a = { ...score.actor('zhen', t, live), talk: .6 };
    speak(t, a); return a;
  };
  const a = posed(T3.words + .51);
  expect(a.talk).toBe(0);
  expect(a.face.jaw).toBeGreaterThan(.39);
  expect(a.face.browSad).toBeGreaterThan(.1);
  expect(take).toBe('m1/defeat.place');
  shut = true;
  const b = posed(T3.down + .04);
  expect(b.line).toBeNull();
  expect(b.face.press).toBeGreaterThan(.9);
  posed(T3.down + 1.4);
  expect(take).toBe('m1/defeat.come-back');
  take = ''; posed(T3.ask + .2); expect(take).toBe('');
});

it('forms the two P closures of kept and place even on a machine with sound off', () => {
  const speak = answers(new Scene());
  let prior = false, closures = 0;
  for (let i = 0; i < 60; ++i) {
    const t = T3.words + .35 + i / 30, a = { ...score.actor('zhen', t, live), talk: .6 };
    speak(t, a);
    const pressed = (a.face.press ?? 0) > .5;
    if (pressed && !prior) closures++;
    prior = pressed;
  }
  expect(closures).toBeGreaterThanOrEqual(2);
});
