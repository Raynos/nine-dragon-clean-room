import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { THE_WHEEL } from '../../src/chapter/ending-scenes';
import { LAST_TUESDAY } from '../../src/chapter/order-scene';
import { Physics } from '../../src/core/physics';
import { Build } from '../../src/places/build';
import { yardBoundaries } from '../../src/places/stack/defense';
import { Score } from '../../src/scene/score';

it.each([1, 2])('keeps both Gauge Yard cameras clear of the pier and copy press through take %i', async take => {
  const yard = new Build();
  yardBoundaries(yard);
  const phys = await Physics.create();
  try {
    phys.addStatic(yard.parts);
    phys.refreshQueries();
    const blocked = new Map<string, string>();
    for (const scene of [LAST_TUESDAY, THE_WHEEL]) {
      const score = new Score(scene, { take: () => take, length: lengthOf, words: wordsOf });
      const base = { ...scene.origin!, yaw: 0 };
      for (const aspect of [1320 / 780, 844 / 390, 402 / 874]) {
        const live = { base, aspect, hero: { pos: base, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
        for (const shot of score.shots) {
          const count = Math.max(1, Math.ceil((shot.end - shot.t) * 60));
          for (let n = 0; n <= count; n++) {
            const t = shot.t + ((shot.end - shot.t - 0.000001) * n) / count;
            const eye = score.lens(t, live).eye;
            // Allow 3 cm of headroom beyond the 45 mm lens used by the journey recorder.
            if (phys.holds(0.045 + 0.03, eye) && !blocked.has(shot.name)) blocked.set(shot.name, JSON.stringify({ t, aspect, eye }));
          }
        }
      }
    }
    expect([...blocked]).toEqual([]);
  } finally {
    phys.world.free();
  }
});
