import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { create } from '../../src/hero/hero';
import { Face } from '../../src/hero/anim/face';
import { MORPHS } from '../../src/hero/head';
import { rng } from '../../src/hero/rng';
import { bookFace } from '../../src/town/shan';
import { NAMED, storyTier } from '../../src/hero/trades';
import type { HeroState } from '../../src/hero/state';

it.each(['desktop', 'phone'] as const)('keeps Shan’s eyes on a nearby listener through gesture and response on %s', screen => {
  const s = NAMED.shan,
    h = create(s.params, s.seed, storyTier('shan', screen), { outfit: s.outfit });
  const { eyeL, eyeR } = h.rig.id;
  const listener = new Vector3(-104, 251.63, -28.5);
  const st: HeroState = {
    pos: { x: -103.31, y: 250.03, z: -27.12 },
    facing: 3.648,
    vel: { x: 0, y: 0, z: 0 },
    grounded: true,
    mode: 'move',
    lookAt: listener,
    speak: 1,
  };
  const miss = (id: number, goal: Vector3) => {
    const b = h.bones[id],
      ray = b.getWorldDirection(new Vector3()),
      towards = goal.clone().sub(b.getWorldPosition(new Vector3()));
    return ray.angleTo(towards);
  };
  function play(goal: Vector3) {
    let total = 0,
      peak = 0;
    for (let i = 0; i < 92; i++) {
      h.update(1 / 60, st);
      h.group.updateMatrixWorld(true);
      if (i < 22) continue;
      const worst = Math.max(miss(eyeL, goal), miss(eyeR, goal));
      total += worst;
      peak = Math.max(worst, peak);
    }
    expect(total / 70).toBeLessThan(0.039);
    expect(peak).toBeLessThan(0.073);
  }
  play(listener);
  st.listen = 1;
  st.speak = 0;
  play(listener);
  // A look down to the pencil should override the implicit conversation partner.
  const pencil = new Vector3(-103.87, 251.3, -28.26);
  st.gaze = pencil;
  play(pencil);
  // Preserve the production budget including the existing hair and eyelash cards.
  expect(h.triangles).toBeLessThanOrEqual(screen === 'desktop' ? 50000 : 24500);
});

it.each([30, 60])('preserves voiced shapes and complete blinks when Shan’s replies are skipped at %i Hz', rate => {
  const played = new Face(rng(633)),
    original = new Face(rng(633));
  const quick = [
    'shan.book',
    'you.ear',
    'shan.other-ear',
    'shan.line',
    'shan.door',
    'you.fishing',
    'shan.pier',
    'shan.bucket',
    'shan.door',
    'you.nothing',
    'shan.again',
    'shan.good',
    'you.knocking',
    'shan.knock',
    'shan.beside',
  ] as const;
  let closed = 0,
    maxDifference = 0,
    peakSmile = 0;
  const speech = ['wide', 'pucker', 'funnel', 'upperUp', 'lowerDown', 'press', 'fv'] as const;
  for (let i = 0; i < rate * 16; i++) {
    const t = i / rate,
      cue = Math.floor(t / 0.267) % quick.length;
    const voice = { jaw: 0.23 + 0.14 * Math.sin(11 * t), wide: 0.17, round: 0.19, press: 0.24, fv: 0.12 };
    const expressive = bookFace(quick[cue], t % 0.267, quick[cue] === 'shan.door');
    played.update(1 / rate, { ...voice, ...expressive }, 0, -0.13, -0.11);
    original.update(1 / rate, voice, 0, -0.13, -0.11);
    maxDifference = Math.max(maxDifference, Math.abs(played.jaw - original.jaw));
    for (const name of speech) {
      const m = MORPHS.indexOf(name);
      maxDifference = Math.max(maxDifference, Math.abs(played.weights[m] - original.weights[m]));
    }
    peakSmile = Math.max(peakSmile, played.weights[MORPHS.indexOf('smileL')]);
    if (original.lid > 0.795) {
      expect(played.lid).toBeGreaterThan(0.78);
      closed++;
    }
  }
  expect(closed).toBeGreaterThan(1);
  expect(maxDifference).toBe(0);
  expect(peakSmile).toBeGreaterThan(0.36);
  expect(bookFace('shan.window', 0.3, false)).toBeNull();
  expect(bookFace('shan.door', 0.5, true)).not.toEqual(bookFace('shan.door', 0.5, false));
});
