import { Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { HO } from '../../src/foes/clips/crew';
import { pailGlance } from '../../src/one/pail-glance';
import { Standing } from '../../src/one/standing';

const ren = new Vector3(0, .03, 3.4), ho = new Vector3(-.025, 1.55, 1.93), pail = new Vector3(.31, 1.41, 2.18);
const listener = ren.clone().add(new Vector3(0, 1.5, 0));
const asVector = (v: { x: number; y: number; z: number }) => new Vector3(v.x, v.y, v.z);

it('looks into the swinging pail and looks up before the chin comes back', () => {
  expect(pailGlance(.58, ren, ho, pail)).toBeNull();
  const shift = new Vector3(.018, -.012, .062);
  const on = pailGlance(.75, ren, ho, pail)!, swung = pailGlance(.75, ren, ho, pail.clone().add(shift))!;
  expect(asVector(on.eyes).distanceTo(pail)).toBeLessThan(.135);
  expect(asVector(swung.eyes).sub(asVector(on.eyes)).distanceTo(shift)).toBeLessThan(.00001);
  const back = pailGlance(.85, ren, ho, pail)!;
  expect(asVector(back.eyes).distanceTo(listener)).toBeLessThan(.001);
  expect(asVector(back.head).distanceTo(ren)).toBeGreaterThan(.2);
  expect(pailGlance(.95, ren, ho, pail)).toBeNull();
});

it.each([24, 30, 60])('keeps the pail inside the two eyes’ reach at %i Hz', rate => {
  const actor = new Standing(new Scene(), HO, { x: 0, z: 1.9, facing: 0 }, { bucket: true });
  const { body } = actor, left = body.bones[body.rig.id.eyeL], right = body.bones[body.rig.id.eyeR];
  actor.speaks = () => true; actor.bears = 'bucket';
  let farthest = 0, samples = 0;
  try {
    for (let i = 0; i < rate * 1.75; i++) {
      const t = .48 + i / (rate * 4.5);
      const look = pailGlance(t, ren, ho, pail);
      actor.looks = () => look?.head ?? ren;
      actor.st.gaze = look?.eyes ?? null;
      actor.draw(1/rate);
      if (t < .73 || t > .80) continue;
      const eyes = left.getWorldPosition(new Vector3()).lerp(right.getWorldPosition(new Vector3()), .5);
      const forward = left.getWorldDirection(new Vector3()).add(right.getWorldDirection(new Vector3())).normalize();
      const error = forward.angleTo(asVector(look!.eyes).sub(eyes));
      farthest = Math.max(error, farthest); samples++;
    }
    expect(samples).toBeGreaterThan(5);
    expect(farthest).toBeLessThan(.1);
  } finally { actor.stop(); }
});
