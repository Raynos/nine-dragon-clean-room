// The first slice played: from a fresh start, by the stick and the buttons, with nobody put anywhere and nothing given.
import { describe, expect, it } from 'vitest';
import { Stranger } from '../../src/game/stranger';
import type { Game } from '../../src/game/game';
import { MAIN } from '../../src/quests/main';
import { at } from '../world/town';
import { begin } from './player';

const diary = (g: Game, where: () => string): string[] => {
  const out: string[] = [];
  g.on((e) => { if (e.type === 'step') out.push(`${g.time.toFixed(0)} s ${e.step.text} ${where()}`); if (e.type === 'down') out.push(`${g.time.toFixed(0)} s down ${where()}`); if (e.type === 'out') throw new Error('a bot may not use the way out'); });
  return out;
};

describe('the first slice', () => {
  it.each(['one', 'two', 'three'])('lets a stranger through its first two quests, who knows only what the screen shows (%s)', async (seed) => {
    const p = await begin(seed), g = p.game, s = new Stranger(g, p.city.rides, seed), log = diary(g, () => at(p.hero.pos));
    s.look.yaw = Math.PI / 2;
    for (let n = 0; g.time < 420 && !g.log.isDone('doors-that-stick'); n++) {
      if (n % 6 === 0) p.city.near(p.hero.pos);
      s.think(); g.tick(s.hand, s.look);
    }
    expect(g.log.save.done, log.join('\n')).toEqual(['covered-road', 'doors-that-stick']);
    expect(g.time, log.join('\n')).toBeLessThan(330);
    expect(s.lost, log.join('\n')).toEqual([]);
  }, 60000);

  // WAITING for the new hand-built ground (18 December 2026): the bot finds no way to the gas main in quest 6, on streets
  // that are being replaced. Nobody is to mend it there. Turn it on again when quests 3 to 8 stand on the new ground.
  it.skip('can be finished: the whole main line, levels 1 to 6', async () => {
    const p = await begin('one'), g = p.game, log = diary(g, () => at(p.hero.pos));
    p.run(2400, () => g.log.isDone('everyone-looks-up'));
    console.info(`${(g.time / 60).toFixed(0)} minutes, level ${g.progress.save.level}, ${g.progress.save.coins} coins, down ${g.downs} times, lost its way ${p.trouble.length} times`);
    expect(g.log.save.done, log.join('\n')).toEqual(MAIN.map((q) => q.id));
    expect(g.progress.save.level).toBe(6);
  }, 120000);
});
