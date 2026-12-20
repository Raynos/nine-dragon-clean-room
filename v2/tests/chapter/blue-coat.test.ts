import { Line3, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { ON_THE_WIRE } from '../../src/chapter/hawk-scenes';
import { blueCoat } from '../../src/chapter/blue-coat';
import { Score } from '../../src/scene/score';
import { inFrame } from '../../src/scene/shot';
import { COURIER } from '../../src/hero/params';
import { create } from '../../src/hero/hero';
import { idleState } from '../../src/hero/state';
import { fingerRest, HAND } from '../../src/hero/skeleton';

it.each([
  ['hero', 1, 16 / 9],
  ['heroPhone', 2, 402 / 874],
] as const)('keeps the Courier’s fingers on the moving blue sleeve through his answer (%s, take %i)', (tier, take, aspect) => {
  const score = new Score(ON_THE_WIRE, { take: () => take, length: lengthOf, words: wordsOf });
  const base = { ...ON_THE_WIRE.origin!, yaw: 0 };
  const live = { base, aspect, hero: { pos: base, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
  const actor = create(COURIER, 1, tier),
    rig = actor.rig,
    st = idleState();
  const reply = score.shots.find(s => s.name === 'In the way')!;
  const insert = score.shots.find(s => s.name === 'Blue')!,
    word = score.lines.find(l => l.id === 'hawk.chose')!;
  const at = (i: number) => actor.bones[i].getWorldPosition(new Vector3());
  const scale = rig.m.hand / 0.189,
    wrist = rig.id.handR;
  // Reference points inside the pads, in each last finger bone’s frame.
  const pads = HAND.len.map((lengths, f) => {
    const digit = fingerRest(f, -1, scale, rig.restPos[wrist], rig.restQ[wrist]);
    const tip = lengths.reduce((a, b) => a + b, 0) - 0.75 * HAND.rad[f];
    const bone = rig.finger('R', f, 2);
    const point = digit.pos
      .addScaledVector(digit.d, tip * scale)
      .sub(rig.restPos[bone])
      .applyQuaternion(rig.restQ[bone].clone().invert());
    return () => point.clone().applyMatrix4(actor.bones[bone].matrixWorld);
  });
  let held = 0,
    min = Infinity,
    max = 0;
  for (let frame = -90; frame < Math.ceil((word.t + 1.6 - insert.t) * 60); frame++) {
    const t = insert.t + frame / 60;
    const cast = new Map(['courier', 'hawk'].map(who => [who, { ...score.actor(who, t, live), talk: 0 }]));
    blueCoat(t, score, cast);
    const h = cast.get('courier')!;
    st.pos = h.pos;
    st.facing = h.facing;
    st.lookAt = h.lookAt;
    st.contact = h.contact;
    actor.update(1 / 60, st);
    if (frame % 3 !== 0 || t < insert.t) continue;
    actor.group.updateMatrixWorld(true);
    if (t >= reply.t && t < reply.end) {
      // A shift of weight used to put one eye through the portrait edge.
      const lens = score.lens(t, live);
      for (const eye of [rig.id.eyeL, rig.id.eyeR]) expect(inFrame(lens, { at: at(eye), r: 0.018 }, aspect, 0.9)).toBe(true);
    }
    const arm = new Line3(at(rig.id.armL), at(rig.id.foreL));
    const gap = (q: Vector3) => q.distanceTo(arm.closestPointToPoint(q, true, new Vector3()));
    if (h.contact?.leftSleeve) {
      const dist = pads.map(read => gap(read()));
      min = Math.min(min, ...dist);
      if (t > insert.t + 0.87 && t < word.t - 0.62) {
        held++;
        max = Math.max(max, ...dist);
        const grip = actor.sockets.gripR.getWorldPosition(new Vector3());
        expect(gap(grip)).toBeCloseTo(0.086, 3);
        if (t < insert.end) expect(inFrame(score.lens(t, live), { at: grip, r: 0.053 }, aspect)).toBe(true);
      }
    }
  }
  // At mid-bicep the sleeve is about 70 mm from the bone. No pads
  // buried in the arm on approach, or floating above it under tension.
  expect(min).toBeGreaterThan(0.056);
  expect(max).toBeLessThan(0.098);
  expect(held).toBeGreaterThan(50);
  expect(st.contact).toBeUndefined();
});
