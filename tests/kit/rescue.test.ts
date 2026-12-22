// The rescues of M6 (K7): each is one move, under five seconds, and being late or missing the jump costs him, never them.
import { expect, it } from 'vitest';
import { play } from '../../src/kit/room';
import { Rescue, rooms } from '../../src/kit/rooms/rescue';

const run = async (how: string) => { const r = await play(rooms[0], { how, secs: 90 }); return { ...r, f: r.game as Rescue }; };
it('played well: everybody out, nothing lost, and Mrs Peng in under five seconds', async () => {
  const { f, hero, t } = await run('well');
  expect(f.ended).toBe('done'); expect(hero.vital.hp).toBe(hero.vital.max); expect([...f.wait.safe].sort()).toEqual(['lok', 'peng', 'sister']);
  console.log(`all out in ${t.toFixed(1)} s, Mrs Peng from the baby on in ${f.took.peng.toFixed(1)} s`);
  expect(f.took.peng).toBeLessThan(5.5);
});
it('too slow under the wardrobe: it folds on his heels, and she is all right', async () => {
  const { f, hero } = await run('slow');
  expect(f.said).toContain('It folds on his heels.'); expect(hero.vital.hp).toBeLessThan(hero.vital.max); expect(f.wait.safe).toContain('peng');
});
it('the gap not jumped with a child on each arm: he falls, and that is the end after a few', async () => {
  const { f } = await run('nojump');
  expect(f.ended).toBe('failed');
});
