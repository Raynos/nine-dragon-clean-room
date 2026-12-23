// The climb through three homes on Coffin Row (D8), in grey: from the lower road to the upper one, by hands and feet alone.
import { expect, it } from 'vitest';
import { play } from '../../src/kit/room';
import { type Climb, rooms } from '../../src/kit/rooms/homes';

it('he comes up through all three homes, one after another, and stands on the upper road', async () => {
  const { game, t, hero } = await play(rooms[0], { yaw: 0, secs: 60, each: (h, _g, s) => { if (process.env.TRACE && Math.round(s * 60) % 30 === 0) console.log(s.toFixed(1), h.st, h.grounded, h.pos.x.toFixed(2), h.pos.y.toFixed(2), h.pos.z.toFixed(2)); } });
  expect((game as Climb).came.length).toBe(3); expect(game.ended).toBe('done'); expect(hero.vital.hp).toBe(100); expect(t).toBeLessThan(30);
});
