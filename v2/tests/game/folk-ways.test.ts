// Nobody looks for a way across the city: it was a third of a second on a slow phone, in the middle of play, to find
// out that it is too far to walk.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Nav } from '../../src/foes/nav';
import { Folk } from '../../src/game/folk';
import { built } from '../../src/game/state';
import { QuestLog } from '../../src/quests/log';
import { begin } from './player';

it('the story sends people on without a search across the city', async () => {
  await begin('one'); // (the city, for where the places are)
  const asked: number[] = [], far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const nav: Nav = { nearest: (p) => ({ ...p }), lineClear: () => true, path: (a, b) => { asked.push(far(a, b)); return [{ ...b }]; } };
  const log = new QuestLog(built()), folk = new Folk(log, nav);
  let moved = 0;
  for (const q of log.quests) for (let n = 0; n < q.steps.length; n++) {
    log.save.on = { [q.id]: n };
    const was = folk.bodies.map((b) => ({ ...b.pos })), at = folk.bodies.map((b) => log.stands(b.person.id));
    // (the hero stands beside each of them in turn: only then is a way looked for)
    for (const b of folk.bodies) folk.tick({ ...b.pos });
    folk.bodies.forEach((b, i) => { if (at[i] && far(was[i], b.pos) > 0) moved++; });
    // (and then far away, so that everybody is where they should be)
    for (let s = 0; s < 3; s++) folk.tick({ x: 0, y: 9000, z: 0 });
  }
  expect(moved).toBeGreaterThan(0);
  expect(Math.max(...asked)).toBeLessThan(90);
});
