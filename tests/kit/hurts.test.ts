// The run over everything that hurts (K5): who looks and listens comes through; who takes no notice does not.
import { expect, it } from 'vitest';
import { play } from '../../src/kit/bout';
import { bouts } from '../../src/kit/bouts/hurts';

it('who minds the lamps, the knocks and the colours comes through nearly whole', async () => {
  for (const seed of [1, 2]) {
    const { game, fight, t } = await play(bouts[0], { secs: 90, seed });
    expect(game.ended, `at ${JSON.stringify(fight.hero.pos)} after ${t}, ${game.said}`).toBe('done');
    expect(fight.fighter.hp / fight.fighter.maxHp).toBeGreaterThan(0.8); expect(t).toBeLessThan(60); expect(game.damper).toBe(1);
  }
}, 60_000);
it('who walks straight on does not: the boots pay once, and the next live row is the last', async () => {
  const { game, s } = await play(bouts[0], { how: 'blind', secs: 90 }).then((r) => ({ game: r.game, s: r }));
  expect(game.ended).toBe('failed'); expect(game.me.boots).toBe(0); expect(s.fight.fighter.down).toBe(true);
}, 60_000);
