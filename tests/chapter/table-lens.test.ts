import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { LUNCH } from '../../src/chapter/direction';
import { Physics } from '../../src/core/physics';
import { create } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import { idleState } from '../../src/hero/state';
import { Build } from '../../src/places/build';
import { noodleHouse } from '../../src/places/stack/noodle-house';
import { Score } from '../../src/scene/score';

it.each([1, 2])('keeps the low cameras on the wrist and face clear of the Noodle House on take %i', async take => {
  const room = new Build();
  noodleHouse(room);
  const phys = await Physics.create();
  try {
    phys.addStatic(room.parts);
    phys.refreshQueries();
    const score = new Score(LUNCH, { take: () => take, length: lengthOf, words: wordsOf });
    const base = { ...LUNCH.origin!, yaw: 0 };
    const close = score.shots.filter(s => ['The name', 'Found you', 'Day off'].includes(s.name));
    expect(close).toHaveLength(3);
    for (const aspect of [1320 / 780, 844 / 390, 402 / 874]) {
      const live = { base, aspect, hero: { pos: base, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
      for (const shot of close) {
        for (let i = 0; i <= 180; i++) {
          const t = shot.t + ((shot.end - shot.t - 1e-6) * i) / 180;
          const { eye } = score.lens(t, live);
          expect(phys.holds(0.075, eye), shot.name).toBe(false);
        }
      }
    }
  } finally {
    phys.world.free();
  }
});

// Skipping to the fall and walking the whole take can leave the front foot on
// opposite sides. The contact pose must still fit the same sleeve and lens.
it.each(['hero', 'heroPhone'] as const)('finishes the step into a directed crouch at both frame rates on %s', tier => {
  const approach = (x: number, facing: number, hz: number) => {
    const hero = create(COURIER, 1, tier);
    const st = idleState();
    st.pos = { x, y: 0.03, z: 2.51 };
    st.facing = facing;
    for (let i = 0; i < hz; i++) hero.anim.update(1 / hz, st);
    st.pos.x = -1.8;
    st.facing = 3.29;
    st.mode = 'cower';
    st.contact = { weight: 1, stance: { x: -1.512, z: 2.399 }, lean: 0.41, bow: -0.27, tilt: -0.49, turn: 0.41 };
    for (let i = 0; i < 2 * hz; i++) hero.anim.update(1 / hz, st);
    const { L, R } = hero.anim.feet;
    expect(L.planted && R.planted).toBe(true);
    return { L, R, head: hero.anim.S.wp[hero.rig.id.head] };
  };
  const a = approach(-2.17, 0, 30),
    b = approach(-1.34, 3.4, 60);
  for (const foot of ['L', 'R'] as const) {
    expect(Math.hypot(a[foot].x - b[foot].x, a[foot].z - b[foot].z)).toBeLessThan(0.007);
  }
  expect(a.head.distanceTo(b.head)).toBeLessThan(0.022);
});
