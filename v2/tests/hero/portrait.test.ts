import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { create } from '../../src/hero/hero';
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
