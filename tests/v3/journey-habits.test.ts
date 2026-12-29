import { expect, test } from 'vitest';
import { lends } from '../../src/moves/lent';
import { Moves } from '../../src/moves/moves';
import { Habits } from '../../src/zone/habits';
import type { HabitsSave } from '../../src/zone/parts/habits';
import { ring } from '../combat/ring';

test('returning to the school after each borrowed move still records a lesson exactly once', async () => {
  const r = await ring({ level: 6 }), { fight } = r;
  const save: HabitsSave = { did: {} }, habits = new Habits(save, fight);
  const school = fight.moves = new Moves(fight, { does: id => id === 'yoke' });
  r.face(['cleaver_boy'], 12);
  habits.tick();
  for (let i = 1; i <= 4; i++) {
    const stop = lends(fight, 'slide');
    habits.tick();
    (fight.moves as Moves).did('slide');
    stop();
    habits.tick();
    school.did('yoke');
    expect(save.did).toEqual({ 'lesson-slide': i, 'lesson-yoke': i });
  }
});
